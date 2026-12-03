export interface AppConfig {
  readonly supabaseUrl: string;
  readonly supabaseKey: string;
}

/**
 * Reads the Supabase address and publishable key. Both are public by design (the key only allows what row-level
 * security allows), but they still come from configuration, never from the source. Fails fast when missing.
 */
export function readConfig(env: Readonly<Record<string, string | undefined>>): AppConfig {
  const supabaseUrl = env["EXPO_PUBLIC_SUPABASE_URL"]?.trim() ?? "";
  const supabaseKey = env["EXPO_PUBLIC_SUPABASE_KEY"]?.trim() ?? "";
  if (!/^https:\/\/\S+$/.test(supabaseUrl) || supabaseKey === "") {
    throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL (https) or EXPO_PUBLIC_SUPABASE_KEY: see apps/mobile/.env.example");
  }
  return { supabaseUrl: supabaseUrl.replace(/\/+$/, ""), supabaseKey };
}
