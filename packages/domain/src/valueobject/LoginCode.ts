import { InvalidLoginCodeError } from "../exception/DomainError.js";

/** Sign-in codes are 6 digits by default; the provider can be set to up to 10. */
const LOGIN_CODE_PATTERN = /^\d{6,10}$/;

/** The one-time code emailed to sign in. Spaces typed or pasted inside it are ignored. */
export class LoginCode {
  private constructor(readonly value: string) {}

  static of(raw: string): LoginCode {
    const value = raw.replace(/\s/g, "");
    if (!LOGIN_CODE_PATTERN.test(value)) {
      throw new InvalidLoginCodeError("A sign-in code is 6 to 10 digits");
    }
    return new LoginCode(value);
  }
}
