import type { AuthError, GoTrueClient, Session } from "@supabase/auth-js";
import {
  Account,
  EmailAddress,
  EmailLogin,
  LoginCode,
  LoginCodeRejectedError,
  LoginRateLimitedError,
  ProviderFailureError,
} from "@snowstamp/domain";

/** The part of the Supabase auth client this adapter uses; tests stand in for it. */
export type AuthClient = Pick<GoTrueClient, "signInWithOtp" | "verifyOtp" | "getSession" | "signOut" | "onAuthStateChange">;

const TOO_MANY_REQUESTS = 429;
const RATE_LIMIT_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);
const REJECTED_CODE_CODES = new Set(["otp_expired", "otp_disabled"]);

function failure(error: AuthError, action: string): Error {
  if (error.status === TOO_MANY_REQUESTS || RATE_LIMIT_CODES.has(error.code ?? "")) {
    return new LoginRateLimitedError(`${action}: ${error.message}`);
  }
  return new ProviderFailureError(`${action}: ${error.message}`);
}

function toAccount(session: Session | null): Account | null {
  if (session === null) {
    return null;
  }
  const { id, email } = session.user;
  if (email === undefined) {
    throw new ProviderFailureError(`Signed-in user ${id} has no email address`);
  }
  return { id, email: EmailAddress.of(email) };
}

/** Supabase adapter for passwordless sign-in with an emailed one-time code. The client keeps the session. */
export class SupabaseEmailLogin implements EmailLogin {
  constructor(private readonly auth: AuthClient) {}

  async sendCode(email: EmailAddress): Promise<void> {
    const { error } = await this.auth.signInWithOtp({ email: email.value, options: { shouldCreateUser: true } });
    if (error !== null) {
      throw failure(error, "Could not send the sign-in code");
    }
  }

  async verifyCode(email: EmailAddress, code: LoginCode): Promise<Account> {
    const { data, error } = await this.auth.verifyOtp({ email: email.value, token: code.value, type: "email" });
    if (error !== null) {
      // Supabase answers a wrong or expired code with 403 otp_expired (older versions: 401 or 400 without a code).
      const rejected = REJECTED_CODE_CODES.has(error.code ?? "") || [400, 401, 403].includes(error.status ?? 0);
      if (rejected && error.status !== TOO_MANY_REQUESTS) {
        throw new LoginCodeRejectedError(`Sign-in code rejected: ${error.message}`);
      }
      throw failure(error, "Could not check the sign-in code");
    }
    const account = toAccount(data.session);
    if (account === null) {
      throw new ProviderFailureError("The sign-in code was accepted but no session was returned");
    }
    return account;
  }

  async currentAccount(): Promise<Account | null> {
    return toAccount(await this.session());
  }

  /** The signed-in user's access token, for calls that row-level security must attribute to them; null if signed out. */
  async accessToken(): Promise<string | null> {
    return (await this.session())?.access_token ?? null;
  }

  async signOut(): Promise<void> {
    const { error } = await this.auth.signOut();
    if (error !== null) {
      throw failure(error, "Could not sign out");
    }
  }

  onAccountChange(listener: (account: Account | null) => void): () => void {
    const { data } = this.auth.onAuthStateChange((_event, session) => listener(toAccount(session)));
    return () => data.subscription.unsubscribe();
  }

  private async session(): Promise<Session | null> {
    const { data, error } = await this.auth.getSession();
    if (error !== null) {
      throw failure(error, "Could not read the session");
    }
    return data.session;
  }
}
