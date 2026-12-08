create or replace view public.browse_videos with (security_invoker = true) as
select v.id, 'video'::text as source, v.user_id, v.title, v.description, v.video_url, v.thumbnail_url, coalesce(v.featured,false) as featured, v.created_at, v.category, v.orientation, v.aspect_ratio, null::text as org_type, null::text as org_slug
from public.videos v where v.deleted_at is null
union all
select p.id, 'post', p.user_id, coalesce(nullif(left(regexp_replace(coalesce(p.content,''), '<[^>]*>', '', 'g'), 120), ''), 'Video'), null, p.video_url, null, false, p.created_at, null, null, null, o.type, o.slug
from public.posts p left join public.organizations o on o.id = p.organization_id
where p.video_url is not null and p.video_url <> '' and p.deleted_at is null and not coalesce(p.is_deleted,false)
  and (p.organization_id is null or (o.deleted_at is null and o.type not in ('group','community_assoc')))
union all
select x.id, 'page_video', o.owner_id, coalesce(nullif(x.title,''), o.name), x.description, x.video_url, x.thumbnail_url, false, x.created_at, null, null, null, o.type, o.slug
from public.organization_videos x join public.organizations o on o.id = x.org_id
where x.video_url is not null and x.video_url <> '' and o.deleted_at is null and o.type not in ('group','community_assoc')
union all
select x.id, 'page_post', x.author_id, coalesce(nullif(x.title,''), o.name), null, x.video_url, null, false, x.created_at, null, null, null, o.type, o.slug
from public.organization_posts x join public.organizations o on o.id = x.org_id
where x.video_url is not null and x.video_url <> '' and o.deleted_at is null and o.type not in ('group','community_assoc');
grant select on public.browse_videos to authenticated;