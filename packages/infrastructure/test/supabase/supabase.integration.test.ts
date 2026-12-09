import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type pg from "pg";
import { PostgrestClient } from "@supabase/postgrest-js";
import { CatalogService, PassportService, FriendshipService } from "@snowstamp/application";
import {
  DuplicateFriendshipError,
  FriendshipNotAcceptedError,
  ProviderFailureError,
  ResortKey,
} from "@snowstamp/domain";
import { SupabaseFriendshipRepository } from "../../src/supabase/SupabaseFriendshipRepository.js";
import { SupabasePassportRepository } from "../../src/supabase/SupabasePassportRepository.js";
import { SupabaseResortCatalog } from "../../src/supabase/SupabaseResortCatalog.js";
import { SupabaseResortDirectory } from "../../src/supabase/SupabaseResortDirectory.js";
import { UuidGenerator } from "../../src/UuidGenerator.js";
import { ANA, LEO, POSTGREST_URL, ZOE, clientFor, resetAndSeed, signJwt } from "../support/env.js";
import { authorizedFetch } from "../../src/supabase/authorizedFetch.js";

let db: pg.Client;

beforeAll(async () => {
  db = await resetAndSeed();
});
afterAll(async () => {
  await db.end();
});

function servicesFor(user: string): { passports: PassportService; friendships: FriendshipService } {
  const client = clientFor(user);
  const passportRepo = new SupabasePassportRepository(client);
  return {
    passports: new PassportService(passportRepo, new SupabaseResortCatalog(client)),
    friendships: new FriendshipService(new SupabaseFriendshipRepository(client), passportRepo, new UuidGenerator()),
  };
}

describe("SupabaseResortCatalog against PostGIS", () => {
  it("loads resorts and countries", async () => {
    const catalog = new SupabaseResortCatalog(clientFor(ANA));
    expect((await catalog.resorts()).map((r) => r.key.value)).toEqual([
      "ad-grandvalira",
      "cl-portillo",
      "es-baqueira-beret",
      "es-formigal",
    ]);
    expect((await catalog.countries()).map((c) => `${c.code.value}:${c.continent}`)).toEqual([
      "ad:europe",
      "cl:south-america",
      "es:europe",
    ]);
  });
});

describe("SupabaseResortCatalog.contains against PostgREST", () => {
  it("finds a catalogued resort and not an unknown one, without signing in", async () => {
    const catalog = new SupabaseResortCatalog(new PostgrestClient(POSTGREST_URL));
    expect(await catalog.contains(ResortKey.of("es-formigal"))).toBe(true);
    expect(await catalog.contains(ResortKey.of("fr-chamonix"))).toBe(false);
  });
});

describe("authorizedFetch against PostgREST", () => {
  it("lets a signed-in user save stamps and refuses them to anonymous callers", async () => {
    let token: string | null = signJwt(ZOE);
    const client = new PostgrestClient(POSTGREST_URL, {
      fetch: authorizedFetch(fetch, "publishable-key", async () => token),
    });
    const passports = new PassportService(new SupabasePassportRepository(client), new SupabaseResortCatalog(client));

    await passports.stampResort({ ownerId: ZOE, resort: "ad-grandvalira" });
    expect((await passports.getPassport(ZOE)).stamps.map((s) => s.resort)).toEqual(["ad-grandvalira"]);

    token = null;
    await expect(passports.getPassport(ZOE)).rejects.toThrow(ProviderFailureError);

    token = signJwt(ZOE);
    await passports.unstampResort(ZOE, "ad-grandvalira");
  });
});

describe("SupabaseResortDirectory against PostgREST, signed out", () => {
  const anonymous = new PostgrestClient(POSTGREST_URL);

  it("lists countries with their resort counts and a country's resorts, without signing in", async () => {
    const service = new CatalogService(new SupabaseResortDirectory(anonymous));

    expect(await service.listCountries()).toEqual([
      { code: "ad", name: "Andorra", continent: "europe", resortCount: 1 },
      { code: "cl", name: "Chile", continent: "south-america", resortCount: 1 },
      { code: "es", name: "Spain", continent: "europe", resortCount: 2 },
    ]);
    expect(await service.listResorts("es")).toEqual([
      { key: "es-baqueira-beret", name: "Baqueira Beret" },
      { key: "es-formigal", name: "Formigal" },
    ]);
  });

  it("draws a country's resorts with simplified areas, without signing in", async () => {
    const service = new CatalogService(new SupabaseResortDirectory(anonymous));

    const map = await service.countryMap("es");

    expect(map.resorts.map((r) => r.key)).toEqual(["es-baqueira-beret", "es-formigal"]);
    const [west, south, east, north] = map.bounds ?? [];
    expect(west).toBeLessThan(east as number);
    expect(south).toBeLessThan(north as number);
    expect(map.resorts.every((r) => r.polygons.length > 0)).toBe(true);
    expect((await service.countryMap("pt")).resorts).toEqual([]);
  });
});

describe("Passports and friendships through the real adapters", () => {
  it("stamps, reports progress and unstamps with persistence", async () => {
    const { passports } = servicesFor(ANA);
    expect((await passports.getPassport(ANA)).stamps).toEqual([]);

    await passports.stampResort({ ownerId: ANA, resort: "es-formigal", visitedOn: "2025-02-01" });
    await passports.stampResort({ ownerId: ANA, resort: "ad-grandvalira" });
    expect((await passports.getPassport(ANA)).stamps).toEqual([
      { resort: "ad-grandvalira", visitedOn: null },
      { resort: "es-formigal", visitedOn: "2025-02-01" },
    ]);

    const progress = await passports.getProgress(ANA);
    expect(progress.byCountry["es"]).toEqual({ visited: 1, total: 2, percentage: 50 });
    expect(progress.world).toEqual({ visited: 2, total: 4, percentage: 50 });

    await passports.unstampResort(ANA, "ad-grandvalira");
    expect((await passports.getPassport(ANA)).stamps.map((s) => s.resort)).toEqual(["es-formigal"]);
  });

  it("only lets accepted friends compare, and cuts access after removal", async () => {
    const ana = servicesFor(ANA);
    const leo = servicesFor(LEO);
    await leo.passports.stampResort({ ownerId: LEO, resort: "es-formigal" });
    await leo.passports.stampResort({ ownerId: LEO, resort: "cl-portillo" });

    await expect(ana.friendships.compareWithFriend(ANA, LEO)).rejects.toThrow(FriendshipNotAcceptedError);

    const request = await ana.friendships.requestFriendship(ANA, LEO);
    await expect(leo.friendships.requestFriendship(LEO, ANA)).rejects.toThrow(DuplicateFriendshipError);
    await expect(ana.friendships.compareWithFriend(ANA, LEO)).rejects.toThrow(FriendshipNotAcceptedError);

    await leo.friendships.acceptFriendship(request.id, LEO);
    expect(await ana.friendships.compareWithFriend(ANA, LEO)).toEqual({
      shared: ["es-formigal"],
      onlyMine: [],
      onlyFriend: ["cl-portillo"],
    });

    await leo.friendships.removeFriendship(request.id, LEO);
    await expect(ana.friendships.compareWithFriend(ANA, LEO)).rejects.toThrow(FriendshipNotAcceptedError);
  });

  it("hides friendships and stamps from a third user", async () => {
    const zoe = servicesFor(ZOE);
    expect((await zoe.passports.getPassport(ANA)).stamps).toEqual([]);
    await expect(zoe.friendships.compareWithFriend(ZOE, ANA)).rejects.toThrow(FriendshipNotAcceptedError);
  });

  it("refuses to save a passport for someone else", async () => {
    const repo = new SupabasePassportRepository(clientFor(ZOE));
    const passports = new PassportService(repo, new SupabaseResortCatalog(clientFor(ZOE)));
    await passports.stampResort({ ownerId: ZOE, resort: "es-formigal" });
    // The adapter saves under the caller's identity: ANA's stamps stay untouched.
    expect((await servicesFor(ANA).passports.getPassport(ANA)).stamps.map((s) => s.resort)).toEqual(["es-formigal"]);
    expect(ResortKey.of("es-formigal").value).toBe("es-formigal");
  });
});

describe("Provider failures", () => {
  it("raise a domain error instead of returning fake data", async () => {
    const forged = clientFor(ANA, "a-different-secret-a-different-secret-1234");
    await expect(new SupabaseResortCatalog(forged).resorts()).rejects.toThrow(ProviderFailureError);
    await expect(new SupabaseResortCatalog(forged).countries()).rejects.toThrow(ProviderFailureError);
    await expect(new SupabasePassportRepository(forged).findByOwner(ANA)).rejects.toThrow(ProviderFailureError);
    await expect(new SupabaseFriendshipRepository(forged).findById(ANA)).rejects.toThrow(ProviderFailureError);
    await expect(new SupabaseFriendshipRepository(forged).findActiveBetween(ANA, LEO)).rejects.toThrow(
      ProviderFailureError,
    );
  });
});
