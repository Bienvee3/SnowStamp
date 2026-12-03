import { describe, expect, it } from "vitest";
import { CountryCode, ProviderFailureError } from "@snowstamp/domain";
import { errorMessage } from "../../src/presentation/errors";

describe("errorMessage", () => {
  it("asks to check the connection when the provider fails", () => {
    expect(errorMessage(new ProviderFailureError("down"))).toMatch(/conexión/);
  });

  it("explains a page that does not exist for a domain rule violation", () => {
    let error: unknown;
    try {
      CountryCode.of("XX-invalid");
    } catch (caught) {
      error = caught;
    }
    expect(errorMessage(error)).toMatch(/no existe/);
  });

  it("falls back to a generic message without blaming the user", () => {
    expect(errorMessage(new Error("boom"))).toMatch(/por nuestra parte/);
  });
});
