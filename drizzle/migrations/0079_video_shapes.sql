create table public.video_shapes (
  media_key text primary key,
  orientation text not null check (orientation in ('portrait','landscape','square')),
  created_at timestamptz not null default now()
);
grant select on public.video_shapes to authenticated, anon;
grant all on public.video_shapes to service_role;
alter table public.video_shapes enable row level security;
create policy "Anyone can read video shapes" on public.video_shapes for select to authenticated, anon using (true);

create or replace function public.video_media_key(u text) returns text language sql immutable set search_path = public as $$
  select regexp_replace(split_part(coalesce(u,''),'?',1), '^.*/object/(sign|public|authenticated)/', '')
$$;

create or replace function public.record_video_shape(p_url text, p_orientation text) returns void
language plpgsql security definer set search_path = public as $$
declare k text := public.video_media_key(p_url);
begin
  if auth.uid() is null or p_orientation not in ('portrait','landscape','square') or k = '' then return; end if;
  if not exists (
    select 1 from public.posts where public.video_media_key(video_url) = k
    union all select 1 from public.organization_videos where public.video_media_key(video_url) = k
    union all select 1 from public.organization_posts where public.video_media_key(video_url) = k
  ) then return; end if;
  insert into public.video_shapes(media_key, orientation) values (k, p_orientation) on conflict do nothing;
end $$;
revoke execute on function public.record_video_shape(text,text) from public, anon;
grant execute on function public.record_video_shape(text,text) to authenticated;

create or replace view public.browse_videos with (security_invoker = true) as
select v.id, 'video'::text as source, v.user_id, v.title, v.description, v.video_url, v.thumbnail_url, coalesce(v.featured,false) as featured, v.created_at, v.category, v.orientation, v.aspect_ratio, null::text as org_type, null::text as org_slug
from public.videos v where v.deleted_at is null
union all
select p.id, 'post', p.user_id, coalesce(nullif(left(regexp_replace(coalesce(p.content,''), '<[^>]*>', '', 'g'), 120), ''), 'Video'), null, p.video_url, null, false, p.created_at, null, (select s.orientation from public.video_shapes s where s.media_key = public.video_media_key(p.video_url)), null, o.type, o.slug
from public.posts p left join public.organizations o on o.id = p.organization_id
where p.video_url is not null and p.video_url <> '' and p.deleted_at is null and not coalesce(p.is_deleted,false)
  and (p.organization_id is null or (o.deleted_at is null and o.type not in ('group','community_assoc')))
union all
select x.id, 'page_video', o.owner_id, coalesce(nullif(x.title,''), o.name), x.description, x.video_url, x.thumbnail_url, false, x.created_at, null, (select s.orientation from public.video_shapes s where s.media_key = public.video_media_key(x.video_url)), null, o.type, o.slug
from public.organization_videos x join public.organizations o on o.id = x.org_id
where x.video_url is not null and x.video_url <> '' and o.deleted_at is null and o.type not in ('group','community_assoc')
union all
select x.id, 'page_post', x.author_id, coalesce(nullif(x.title,''), o.name), null, x.video_url, null, false, x.created_at, null, (select s.orientation from public.video_shapes s where s.media_key = public.video_media_key(x.video_url)), null, o.type, o.slug
from public.organization_posts x join public.organizations o on o.id = x.org_id
where x.video_url is not null and x.video_url <> '' and o.deleted_at is null and o.type not in ('group','community_assoc');
grant select on public.browse_videos to authenticated;