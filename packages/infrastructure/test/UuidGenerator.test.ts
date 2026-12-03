import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderFailureError } from "@snowstamp/domain";
import { UuidGenerator } from "../src/UuidGenerator.js";

describe("UuidGenerator", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns distinct RFC 4122 UUIDs", () => {
    const ids = new UuidGenerator();
    const [a, b] = [ids.next(), ids.next()];
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
  });

  it("fails fast when the runtime has no secure UUID source", () => {
    vi.stubGlobal("crypto", undefined);
    expect(() => new UuidGenerator().next()).toThrow(ProviderFailureError);
  });
});
