import { describe, expect, it } from "vitest";
import { AuthApiError, type Session } from "@supabase/auth-js";
import {
  EmailAddress,
  LoginCode,
  LoginCodeRejectedError,
  LoginRateLimitedError,
  ProviderFailureError,
} from "@snowstamp/domain";
import { type AuthClient, SupabaseEmailLogin } from "../../src/supabase/SupabaseEmailLogin.js";

const ana = EmailAddress.of("ana@example.com");
const code = LoginCode.of("123456");
const session = (email: string | undefined): Session =>
  ({ access_token: "token-a", user: { id: "user-a", email } }) as unknown as Session;

/** Stands in for the Supabase auth client with fixed answers; only the calls the adapter makes are filled in. */
function client(answers: Partial<Record<keyof AuthClient, unknown>>, sent: unknown[] = []): AuthClient {
  const answer = (name: keyof AuthClient) => async (arg?: unknown) => {
    sent.push({ [name]: arg });
    return answers[name];
  };
  return {
    signInWithOtp: answer("signInWithOtp"),
    verifyOtp: answer("verifyOtp"),
    getSession: answer("getSession"),
    signOut: answer("signOut"),
    onAuthStateChange: answers.onAuthStateChange,
  } as unknown as AuthClient;
}

const ok = { data: {}, error: null };
const apiError = (status: number, errorCode?: string) => ({
  data: { session: null, user: null },
  error: new AuthApiError("provider says no", status, errorCode),
});

describe("SupabaseEmailLogin", () => {
  it("asks for a code for the address, creating the account if new", async () => {
    const sent: unknown[] = [];
    await new SupabaseEmailLogin(client({ signInWithOtp: ok }, sent)).sendCode(ana);
    expect(sent).toEqual([{ signInWithOtp: { email: "ana@example.com", options: { shouldCreateUser: true } } }]);
  });

  it("maps a send rate limit to LoginRateLimitedError and other failures to ProviderFailureError", async () => {
    await expect(
      new SupabaseEmailLogin(client({ signInWithOtp: apiError(429, "over_email_send_rate_limit") })).sendCode(ana),
    ).rejects.toThrow(LoginRateLimitedError);
    await expect(new SupabaseEmailLogin(client({ signInWithOtp: apiError(500) })).sendCode(ana)).rejects.toThrow(
      ProviderFailureError,
    );
  });

  it("signs in with a valid code and returns the account", async () => {
    const sent: unknown[] = [];
    const login = new SupabaseEmailLogin(client({ verifyOtp: { data: { session: session("ana@example.com") }, error: null } }, sent));

    const account = await login.verifyCode(ana, code);

    expect(account.id).toBe("user-a");
    expect(account.email.value).toBe("ana@example.com");
    expect(sent).toEqual([{ verifyOtp: { email: "ana@example.com", token: "123456", type: "email" } }]);
  });

  it.each([
    [403, "otp_expired"],
    [401, undefined],
    [400, undefined],
  ])("maps a %i %s answer to LoginCodeRejectedError", async (status, errorCode) => {
    await expect(
      new SupabaseEmailLogin(client({ verifyOtp: apiError(status, errorCode) })).verifyCode(ana, code),
    ).rejects.toThrow(LoginCodeRejectedError);
  });

  it("maps a verify rate limit and a server error apart from a wrong code", async () => {
    await expect(
      new SupabaseEmailLogin(client({ verifyOtp: apiError(429, "over_request_rate_limit") })).verifyCode(ana, code),
    ).rejects.toThrow(LoginRateLimitedError);
    await expect(new SupabaseEmailLogin(client({ verifyOtp: apiError(502) })).verifyCode(ana, code)).rejects.toThrow(
      ProviderFailureError,
    );
  });

  it("fails when an accepted code brings no session", async () => {
    await expect(
      new SupabaseEmailLogin(client({ verifyOtp: { data: { session: null }, error: null } })).verifyCode(ana, code),
    ).rejects.toThrow(ProviderFailureError);
  });

  it("reads the current account and its access token from the kept session", async () => {
    const login = new SupabaseEmailLogin(client({ getSession: { data: { session: session("ana@example.com") }, error: null } }));
    expect((await login.currentAccount())?.email.value).toBe("ana@example.com");
    expect(await login.accessToken()).toBe("token-a");

    const signedOut = new SupabaseEmailLogin(client({ getSession: { data: { session: null }, error: null } }));
    expect(await signedOut.currentAccount()).toBeNull();
    expect(await signedOut.accessToken()).toBeNull();
  });

  it("rejects a session whose user has no email, and a session it cannot read", async () => {
    await expect(
      new SupabaseEmailLogin(client({ getSession: { data: { session: session(undefined) }, error: null } })).currentAccount(),
    ).rejects.toThrow(ProviderFailureError);
    await expect(
      new SupabaseEmailLogin(client({ getSession: { data: { session: null }, error: new AuthApiError("x", 500, undefined) } })).currentAccount(),
    ).rejects.toThrow(ProviderFailureError);
  });

  it("signs out, and reports a failed sign-out", async () => {
    await expect(new SupabaseEmailLogin(client({ signOut: { error: null } })).signOut()).resolves.toBeUndefined();
    await expect(
      new SupabaseEmailLogin(client({ signOut: { error: new AuthApiError("x", 500, undefined) } })).signOut(),
    ).rejects.toThrow(ProviderFailureError);
  });

  it("turns session changes into account changes until unsubscribed", async () => {
    let emit: (event: string, s: Session | null) => void = () => undefined;
    let unsubscribed = false;
    const login = new SupabaseEmailLogin(
      client({
        onAuthStateChange: (callback: (event: string, s: Session | null) => void) => {
          emit = callback;
          return { data: { subscription: { unsubscribe: () => (unsubscribed = true) } } };
        },
      }),
    );
    const seen: (string | null)[] = [];

    const stop = login.onAccountChange((account) => seen.push(account?.email.value ?? null));
    emit("SIGNED_IN", session("ana@example.com"));
    emit("SIGNED_OUT", null);
    stop();

    expect(seen).toEqual(["ana@example.com", null]);
    expect(unsubscribed).toBe(true);
  });
});
