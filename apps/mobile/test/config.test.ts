import { describe, expect, it } from "vitest";
import { readConfig } from "../src/config";

describe("readConfig", () => {
  it("reads the address and key, trimming a trailing slash", () => {
    const config = readConfig({
      EXPO_PUBLIC_SUPABASE_URL: " https://example.supabase.co/ ",
      EXPO_PUBLIC_SUPABASE_KEY: "sb_publishable_test",
    });
    expect(config).toEqual({ supabaseUrl: "https://example.supabase.co", supabaseKey: "sb_publishable_test" });
  });

  it("fails fast when a value is missing", () => {
    expect(() => readConfig({ EXPO_PUBLIC_SUPABASE_URL: "https://example.supabase.co" })).toThrow(/EXPO_PUBLIC/);
    expect(() => readConfig({ EXPO_PUBLIC_SUPABASE_KEY: "k" })).toThrow(/EXPO_PUBLIC/);
  });

  it("rejects an address that is not https", () => {
    expect(() =>
      readConfig({ EXPO_PUBLIC_SUPABASE_URL: "http://example.supabase.co", EXPO_PUBLIC_SUPABASE_KEY: "k" }),
    ).toThrow(/https/);
  });
});
