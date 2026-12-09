import "react-native-url-polyfill/auto";
import { AccountService, CatalogService, PassportService } from "@snowstamp/application";
import {
  ChunkedStorage,
  type KeyValueStore,
  SupabaseEmailLogin,
  SupabasePassportRepository,
  SupabaseResortCatalog,
  SupabaseResortDirectory,
  authorizedFetch,
} from "@snowstamp/infrastructure";
import { GoTrueClient } from "@supabase/auth-js";
import { PostgrestClient } from "@supabase/postgrest-js";
import * as SecureStore from "expo-secure-store";
import { readConfig } from "./config";

// Composition root: the only place that knows which adapters the app uses.
// Expo inlines EXPO_PUBLIC_* variables only when they are read by their literal name.
const config = readConfig({
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_KEY: process.env.EXPO_PUBLIC_SUPABASE_KEY,
});

/** The session lives in the phone's encrypted store (Keychain / Keystore), split to fit its size limit. */
const secureStore: KeyValueStore = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

const auth = new GoTrueClient({
  url: `${config.supabaseUrl}/auth/v1`,
  headers: { apikey: config.supabaseKey },
  storageKey: "snowstamp.auth",
  storage: new ChunkedStorage(secureStore),
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,
});
const login = new SupabaseEmailLogin(auth);

// Every database call carries the signed-in user's token when there is one; row-level security does the rest.
const rest = new PostgrestClient(`${config.supabaseUrl}/rest/v1`, {
  fetch: authorizedFetch(fetch, config.supabaseKey, () => login.accessToken()),
});

export const catalog = new CatalogService(new SupabaseResortDirectory(rest));
export const accounts = new AccountService(login);
export const passports = new PassportService(new SupabasePassportRepository(rest), new SupabaseResortCatalog(rest));

/** Keep the session fresh only while the app is on screen, as the auth client recommends on phones. */
export const sessionRefresh = {
  start: () => auth.startAutoRefresh(),
  stop: () => auth.stopAutoRefresh(),
};
