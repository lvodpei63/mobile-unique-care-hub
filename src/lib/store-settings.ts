import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type Banner = { image: string; title: string; active: boolean };
export function readBanners(value: Json): Banner[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (!v || typeof v !== "object" || Array.isArray(v) || typeof v["image"] !== "string") return [];
    return [{ image: v["image"], title: typeof v["title"] === "string" ? v["title"] : "", active: v["active"] !== false }];
  });
}
export const storeSettingsQuery = () => queryOptions({
  queryKey: ["store-settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  },
  staleTime: 0,
  refetchInterval: 5000,
});