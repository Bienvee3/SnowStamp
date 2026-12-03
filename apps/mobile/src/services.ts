import { CatalogService } from "@snowstamp/application";
import { SupabaseResortDirectory } from "@snowstamp/infrastructure";
import { PostgrestClient } from "@supabase/postgrest-js";
import { readConfig } from "./config";

// Composition root: the only place that knows which adapters the app uses.
// Expo inlines EXPO_PUBLIC_* variables only when they are read by their literal name.
const config = readConfig({
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_KEY: process.env.EXPO_PUBLIC_SUPABASE_KEY,
});

const rest = new PostgrestClient(`${config.supabaseUrl}/rest/v1`, { headers: { apikey: config.supabaseKey } });

export const catalog = new CatalogService(new SupabaseResortDirectory(rest));
