import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const BRAND_NAME = "Achados da Bella";

export type SiteSettings = {
  name: string;
  slogan: string;
  logo_url: string | null;
  favicon_url: string | null;
  banner_url: string | null;
  social_image_url: string | null;
  primary_color: string;
  secondary_color: string;
};

export const defaultSite: SiteSettings = {
  name: BRAND_NAME,
  slogan: "",
  logo_url: null,
  favicon_url: null,
  banner_url: null,
  social_image_url: null,
  primary_color: "#FFC107",
  secondary_color: "#0A0A0A",
};

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const { data } = await supabase.from("settings").select("value").eq("key", "site").maybeSingle();
  return { ...defaultSite, ...((data?.value as Partial<SiteSettings>) ?? {}), name: BRAND_NAME };
}

export function useSiteSettings() {
  return useQuery({
    queryKey: ["settings-site"],
    queryFn: fetchSiteSettings,
    staleTime: 60_000,
  });
}
