import { describe, expect, it } from "vitest";
import {
  CountryCode,
  InvalidEmailError,
  InvalidLoginCodeError,
  LoginCodeRejectedError,
  LoginRateLimitedError,
  ProviderFailureError,
} from "@snowstamp/domain";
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

  it.each([
    [new InvalidEmailError("x"), /correo/],
    [new InvalidLoginCodeError("x"), /6 números/],
    [new LoginCodeRejectedError("x"), /Pide uno nuevo/],
    [new LoginRateLimitedError("x"), /Espera un minuto/],
  ])("says what to do for each sign-in problem (%s)", (error, expected) => {
    expect(errorMessage(error)).toMatch(expected);
  });

  it("falls back to a generic message without blaming the user", () => {
    expect(errorMessage(new Error("boom"))).toMatch(/por nuestra parte/);
  });
});
