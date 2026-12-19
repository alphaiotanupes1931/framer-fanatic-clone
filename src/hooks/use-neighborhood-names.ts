import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// One shared read of the neighborhoods table, so every create form offers the
// same alphabetical list.
let cached: string[] | null = null;
let pending: Promise<string[]> | null = null;

function loadNeighborhoodNames(): Promise<string[]> {
  if (cached) return Promise.resolve(cached);
  pending ??= (async () => {
    const { data, error } = await supabase.from("neighborhoods").select("name").order("name");
    if (error || !data) {
      pending = null;
      return [];
    }
    cached = Array.from(new Set(data.map((n) => n.name)));
    return cached;
  })();
  return pending;
}

export function useNeighborhoodNames(): string[] {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    void loadNeighborhoodNames().then((list) => { if (alive) setNames(list); });
    return () => { alive = false; };
  }, []);
  return names;
}
