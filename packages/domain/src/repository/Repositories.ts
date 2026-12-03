import { Country } from "../model/Country.js";
import { Friendship } from "../model/Friendship.js";
import { Passport } from "../model/Passport.js";
import { Resort } from "../model/Resort.js";
import { CountryCode } from "../valueobject/CountryCode.js";
import { ResortKey } from "../valueobject/ResortKey.js";

/** A country as listed for browsing: its display name and how many resorts it has. */
export interface CountryListing {
  readonly country: Country;
  readonly name: string;
  readonly resortCount: number;
}

/** A resort as listed for browsing, without its geometry. */
export interface ResortListing {
  readonly key: ResortKey;
  readonly name: string;
}

/** Read-only reference data: the resort and country catalog. */
export interface ResortCatalog {
  resorts(): Promise<readonly Resort[]>;
  countries(): Promise<readonly Country[]>;
}

/** Read-only, geometry-free view of the catalog, for browsing countries and their resorts. */
export interface ResortDirectory {
  countries(): Promise<readonly CountryListing[]>;
  resortsIn(country: CountryCode): Promise<readonly ResortListing[]>;
  /** The resorts of a country with areas simplified for drawing on a map (not for measuring). */
  resortMapOf(country: CountryCode): Promise<readonly Resort[]>;
}

export interface PassportRepository {
  findByOwner(ownerId: string): Promise<Passport | null>;
  save(passport: Passport): Promise<void>;
}

export interface FriendshipRepository {
  findById(id: string): Promise<Friendship | null>;
  /** The requested or accepted friendship between two users, in either direction. Removed ones are ignored. */
  findActiveBetween(userA: string, userB: string): Promise<Friendship | null>;
  save(friendship: Friendship): Promise<void>;
}

/** Port: source of new unique identifiers. */
export interface IdGenerator {
  next(): string;
}
