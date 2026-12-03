import { ProviderFailureError, type IdGenerator } from "@snowstamp/domain";

/**
 * Real adapter for the IdGenerator port: random UUIDs from the standard Web Crypto API, available in Node and,
 * through a polyfill, in React Native. No Node-only import, so the package also bundles for the mobile app.
 */
export class UuidGenerator implements IdGenerator {
  next(): string {
    const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
    if (crypto?.randomUUID === undefined) {
      throw new ProviderFailureError("No secure random UUID source (crypto.randomUUID) in this runtime");
    }
    return crypto.randomUUID();
  }
}
