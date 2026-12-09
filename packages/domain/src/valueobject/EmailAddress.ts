import { InvalidEmailError } from "../exception/DomainError.js";

/** One @, no spaces, a dot in the domain: enough to catch typos; the emailed code proves the address is real. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTH = 254;

/** An email address, trimmed and lowercased so the same person always signs in as the same account. */
export class EmailAddress {
  private constructor(readonly value: string) {}

  static of(raw: string): EmailAddress {
    const value = raw.trim().toLowerCase();
    if (value.length > MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
      throw new InvalidEmailError(`Invalid email address: "${raw}"`);
    }
    return new EmailAddress(value);
  }

  equals(other: EmailAddress): boolean {
    return this.value === other.value;
  }
}
