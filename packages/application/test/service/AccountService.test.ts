import { describe, expect, it, vi } from "vitest";
import {
  InvalidEmailError,
  InvalidLoginCodeError,
  LoginCodeRejectedError,
  LoginRateLimitedError,
} from "@snowstamp/domain";
import { AccountService } from "../../src/service/AccountService.js";
import { InMemoryEmailLogin } from "../support/inMemory.js";

describe("AccountService", () => {
  it("signs in with the emailed code, normalizing the address", async () => {
    const service = new AccountService(new InMemoryEmailLogin());

    await service.sendCode(" Ana@Example.com ");
    const account = await service.verifyCode("ana@example.com", "123 456");

    expect(account).toEqual({ id: "user-ana@example.com", email: "ana@example.com" });
    expect(await service.currentAccount()).toEqual(account);
  });

  it("rejects a malformed address before contacting the provider", async () => {
    const login = new InMemoryEmailLogin();
    const send = vi.spyOn(login, "sendCode");

    await expect(new AccountService(login).sendCode("ana@")).rejects.toThrow(InvalidEmailError);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a code that is not 6 to 10 digits before contacting the provider", async () => {
    await expect(new AccountService(new InMemoryEmailLogin()).verifyCode("ana@example.com", "12ab")).rejects.toThrow(
      InvalidLoginCodeError,
    );
  });

  it("passes on a wrong code and a rate limit from the provider", async () => {
    const login = new InMemoryEmailLogin();
    const service = new AccountService(login);
    await service.sendCode("ana@example.com");

    await expect(service.verifyCode("ana@example.com", "000000")).rejects.toThrow(LoginCodeRejectedError);
    login.rateLimited = true;
    await expect(service.sendCode("ana@example.com")).rejects.toThrow(LoginRateLimitedError);
  });

  it("is signed out until a code is verified, and after signing out", async () => {
    const service = new AccountService(new InMemoryEmailLogin());
    expect(await service.currentAccount()).toBeNull();

    await service.sendCode("ana@example.com");
    await service.verifyCode("ana@example.com", "123456");
    await service.signOut();

    expect(await service.currentAccount()).toBeNull();
  });

  it("reports sign-ins and sign-outs to followers until they stop", async () => {
    const service = new AccountService(new InMemoryEmailLogin());
    const seen: (string | null)[] = [];
    const stop = service.onAccountChange((account) => seen.push(account?.email ?? null));

    await service.sendCode("ana@example.com");
    await service.verifyCode("ana@example.com", "123456");
    await service.signOut();
    stop();
    await service.verifyCode("ana@example.com", "123456");

    expect(seen).toEqual(["ana@example.com", null]);
  });
});
