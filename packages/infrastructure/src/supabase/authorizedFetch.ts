type Fetch = typeof fetch;

/**
 * Wraps fetch so every request to Supabase carries the project's publishable key and, when someone is signed in,
 * their access token; otherwise it goes out as the anonymous role. Row-level security decides the rest.
 */
export function authorizedFetch(base: Fetch, publishableKey: string, accessToken: () => Promise<string | null>): Fetch {
  return async (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("apikey", publishableKey);
    const token = await accessToken();
    if (token === null) {
      headers.delete("Authorization");
    } else {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return base(input, { ...init, headers });
  };
}
