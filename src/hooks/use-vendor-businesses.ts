import { useQuery } from "@tanstack/react-query";
import { useCurrentProfile } from "@/components/app-layout";
import { supabase } from "@/integrations/supabase/client";
import { vendorBusinessIds } from "@/lib/festival-vendor";

export function useVendorBusinesses(items: readonly Record<string, string>[], enabled = true) {
  const profile = useCurrentProfile();
  const ids = vendorBusinessIds(items);
  const query = useQuery({
    queryKey: ["festival-vendor-businesses", profile?.id ?? "visitor", ids],
    enabled: enabled && ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("organizations")
        .select("id,name,slug,subtype,avatar_url,tagline,bio,website")
        .in("id", ids).in("type", ["business", "arts_org"])
        .eq("is_public", true).eq("hidden_from_showcase", false);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
  return query.data ?? [];
}