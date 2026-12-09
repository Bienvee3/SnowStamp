import { Country } from "../model/Country.js";
import { Friendship } from "../model/Friendship.js";
import { Passport } from "../model/Passport.js";
import { Resort } from "../model/Resort.js";
import { CountryCode } from "../valueobject/CountryCode.js";
import { EmailAddress } from "../valueobject/EmailAddress.js";
import { LoginCode } from "../valueobject/LoginCode.js";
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
  /** Whether a resort is in the catalog, without loading any geometry. */
  contains(key: ResortKey): Promise<boolean>;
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

/** A signed-in person: the provider's user id (owner of the passport) and the address they signed in with. */
export interface Account {
  readonly id: string;
  readonly email: EmailAddress;
}

/**
 * Port: passwordless sign-in with a one-time code sent by email. Signing in with a new address creates the account.
 * Implementations keep the session between app launches and raise LoginCodeRejectedError, LoginRateLimitedError or
 * ProviderFailureError.
 */
export interface EmailLogin {
  sendCode(email: EmailAddress): Promise<void>;
  verifyCode(email: EmailAddress, code: LoginCode): Promise<Account>;
  /** The signed-in account, or null when nobody is signed in. */
  currentAccount(): Promise<Account | null>;
  signOut(): Promise<void>;
  /** Calls the listener whenever someone signs in or out; returns a function that stops listening. */
  onAccountChange(listener: (account: Account | null) => void): () => void;
}
