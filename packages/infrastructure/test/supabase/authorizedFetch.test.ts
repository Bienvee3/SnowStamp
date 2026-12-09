import { describe, expect, it } from "vitest";
import { authorizedFetch } from "../../src/supabase/authorizedFetch.js";

function recordingFetch(): { fetch: typeof fetch; headers: () => Headers } {
  let seen = new Headers();
  return {
    fetch: async (_input, init) => {
      seen = new Headers(init?.headers);
      return new Response("[]");
    },
    headers: () => seen,
  };
}

describe("authorizedFetch", () => {
  it("sends the publishable key and the signed-in user's token", async () => {
    const base = recordingFetch();
    const wrapped = authorizedFetch(base.fetch, "pk", async () => "user-token");

    await wrapped("https://x.supabase.co/rest/v1/stamps", { headers: { Prefer: "count=none" } });

    expect(base.headers().get("apikey")).toBe("pk");
    expect(base.headers().get("Authorization")).toBe("Bearer user-token");
    expect(base.headers().get("Prefer")).toBe("count=none");
  });

  it("goes out as anonymous when nobody is signed in, dropping any stale token", async () => {
    const base = recordingFetch();
    const wrapped = authorizedFetch(base.fetch, "pk", async () => null);

    await wrapped("https://x.supabase.co/rest/v1/resorts", { headers: { Authorization: "Bearer old" } });

    expect(base.headers().get("apikey")).toBe("pk");
    expect(base.headers().has("Authorization")).toBe(false);
  });
});
