import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "resident" | "visitor" | "artist" | "admin";

let cachedUserId: string | null = null;
let cachedRoles: UserRole[] | null = null;
let inflightRoles: Promise<UserRole[]> | null = null;
let authListenerBound = false;
const roleSubscribers = new Set<(roles: UserRole[]) => void>();

function publishRoles(roles: UserRole[]) {
  cachedRoles = roles;
  for (const fn of roleSubscribers) fn(roles);
}

function bindAuthListenerOnce() {
  if (authListenerBound || typeof window === "undefined") return;
  authListenerBound = true;
  supabase.auth.onAuthStateChange((event, session) => {
    // Skip INITIAL_SESSION so mounting hooks do not trigger duplicate fetches.
    if (event === "INITIAL_SESSION") return;
    const nextUid = session?.user?.id ?? null;
    if (nextUid === cachedUserId && cachedRoles !== null) return;
    cachedUserId = nextUid;
    cachedRoles = null;
    inflightRoles = null;
    if (!nextUid) {
      publishRoles([]);
      return;
    }
    void readUserRoles(nextUid).then(publishRoles);
  });
}

export async function readUserRoles(knownUid?: string | null): Promise<UserRole[]> {
  bindAuthListenerOnce();
  let uid = knownUid;
  if (uid === undefined) {
    const { data: sess } = await supabase.auth.getSession();
    uid = sess.session?.user.id ?? null;
  }
  if (!uid) {
    cachedUserId = null;
    cachedRoles = [];
    return [];
  }
  if (cachedUserId === uid && cachedRoles !== null) return cachedRoles;
  if (cachedUserId === uid && inflightRoles) return inflightRoles;

  cachedUserId = uid;
  inflightRoles = (async () => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", uid);
    const next = ((data as { role: UserRole }[] | null) ?? []).map((r) => r.role);
    cachedRoles = next;
    return next;
  })().finally(() => {
    inflightRoles = null;
  });
  return inflightRoles;
}

export function subscribeUserRoles(fn: (roles: UserRole[]) => void) {
  bindAuthListenerOnce();
  roleSubscribers.add(fn);
  return () => { roleSubscribers.delete(fn); };
}

export function useUserRole() {
  const [roles, setRoles] = useState<UserRole[]>(cachedRoles ?? []);
  const [loading, setLoading] = useState(cachedRoles === null);

  useEffect(() => {
    let cancelled = false;
    const unsub = subscribeUserRoles((next) => {
      if (!cancelled) { setRoles(next); setLoading(false); }
    });
    (async () => {
      const next = await readUserRoles();
      if (cancelled) return;
      setRoles(next);
      setLoading(false);
    })();
    return () => { cancelled = true; unsub(); };
  }, []);

  return {
    roles,
    loading,
    isArtist: roles.includes("artist"),
    isResident: roles.includes("resident") && !roles.includes("artist"),
    isVisitor: roles.includes("visitor") && !roles.includes("artist"),
    isAdmin: roles.includes("admin"),
  };
}