import {
  Account,
  EmailAddress,
  EmailLogin,
  LoginCode,
  LoginCodeRejectedError,
  LoginRateLimitedError,
  Country,
  Friendship,
  FriendshipRepository,
  FriendshipState,
  IdGenerator,
  Passport,
  PassportRepository,
  Resort,
  ResortArea,
  ResortCatalog,
  ResortKey,
  Coordinate,
  Continent,
  CountryCode,
  CountryListing,
  ResortDirectory,
  ResortListing,
} from "@snowstamp/domain";

/** Offline stub adapters used by application tests (the same ones serve local development). */
export class InMemoryPassports implements PassportRepository {
  private readonly store = new Map<string, Passport>();
  async findByOwner(ownerId: string): Promise<Passport | null> {
    return this.store.get(ownerId) ?? null;
  }
  async save(passport: Passport): Promise<void> {
    this.store.set(passport.ownerId, passport);
  }
}

export class InMemoryFriendships implements FriendshipRepository {
  private readonly store = new Map<string, Friendship>();
  async findById(id: string): Promise<Friendship | null> {
    return this.store.get(id) ?? null;
  }
  async findActiveBetween(a: string, b: string): Promise<Friendship | null> {
    return (
      [...this.store.values()].find(
        (f) => f.state !== FriendshipState.Removed && f.involves(a) && f.involves(b),
      ) ?? null
    );
  }
  async save(friendship: Friendship): Promise<void> {
    this.store.set(friendship.id, friendship);
  }
}

export class SequentialIds implements IdGenerator {
  private counter = 0;
  next(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}

const box = (west: number, south: number, east: number, north: number): ResortArea => {
  const c = (x: number, y: number): Coordinate => Coordinate.of(x, y);
  return ResortArea.of([{ outer: [c(west, south), c(east, south), c(east, north), c(west, north), c(west, south)], holes: [] }]);
};

export class FixedCatalog implements ResortCatalog {
  private readonly all = [
    Resort.create(ResortKey.of("es-formigal"), "Formigal", box(-0.42, 42.76, -0.34, 42.8)),
    Resort.create(ResortKey.of("es-baqueira-beret"), "Baqueira Beret", box(0.9, 42.68, 0.98, 42.72)),
    Resort.create(ResortKey.of("ad-grandvalira"), "Grandvalira", box(1.6, 42.52, 1.74, 42.58)),
  ];
  async resorts(): Promise<readonly Resort[]> {
    return this.all;
  }
  async countries(): Promise<readonly Country[]> {
    return [
      Country.of(CountryCode.of("es"), Continent.Europe),
      Country.of(CountryCode.of("ad"), Continent.Europe),
    ];
  }
  async contains(key: ResortKey): Promise<boolean> {
    return this.all.some((r) => r.key.equals(key));
  }
}

/** Directory stub with an unsorted, accented sample and a country without resorts. */
export class FixedDirectory implements ResortDirectory {
  async countries(): Promise<readonly CountryListing[]> {
    return [
      { country: Country.of(CountryCode.of("es"), Continent.Europe), name: "España", resortCount: 2 },
      { country: Country.of(CountryCode.of("pt"), Continent.Europe), name: "Portugal", resortCount: 0 },
      { country: Country.of(CountryCode.of("at"), Continent.Europe), name: "Austria", resortCount: 3 },
      { country: Country.of(CountryCode.of("ad"), Continent.Europe), name: "Andorra", resortCount: 3 },
    ];
  }
  async resortsIn(country: CountryCode): Promise<readonly ResortListing[]> {
    const all: Record<string, ResortListing[]> = {
      es: [
        { key: ResortKey.of("es-valdesqui"), name: "Valdesquí" },
        { key: ResortKey.of("es-alto-campoo"), name: "Alto Campoo" },
        { key: ResortKey.of("es-astun"), name: "Astún" },
      ],
    };
    return all[country.value] ?? [];
  }
  async resortMapOf(country: CountryCode): Promise<readonly Resort[]> {
    const square = (w: number, s: number, e: number, n: number) => [
      Coordinate.of(w, s),
      Coordinate.of(e, s),
      Coordinate.of(e, n),
      Coordinate.of(w, n),
      Coordinate.of(w, s),
    ];
    const all: Record<string, Resort[]> = {
      es: [
        Resort.create(ResortKey.of("es-valdesqui"), "Valdesquí", ResortArea.of([{ outer: square(-3.9, 40.8, -3.8, 40.9), holes: [] }])),
        Resort.create(
          ResortKey.of("es-astun"),
          "Astún",
          ResortArea.of([{ outer: square(-0.6, 42.8, -0.5, 42.9), holes: [square(-0.58, 42.82, -0.56, 42.84)] }]),
        ),
      ],
    };
    return all[country.value] ?? [];
  }
}

/** Offline sign-in: every address gets the code 123456; a second wrong code in a row is never accepted either. */
export class InMemoryEmailLogin implements EmailLogin {
  static readonly CODE = "123456";
  private account: Account | null = null;
  private readonly sentTo = new Set<string>();
  private readonly listeners = new Set<(account: Account | null) => void>();
  rateLimited = false;

  async sendCode(email: EmailAddress): Promise<void> {
    if (this.rateLimited) {
      throw new LoginRateLimitedError("Wait before asking for another code");
    }
    this.sentTo.add(email.value);
  }
  async verifyCode(email: EmailAddress, code: LoginCode): Promise<Account> {
    if (!this.sentTo.has(email.value) || code.value !== InMemoryEmailLogin.CODE) {
      throw new LoginCodeRejectedError("Wrong or expired code");
    }
    this.account = { id: `user-${email.value}`, email };
    this.listeners.forEach((l) => l(this.account));
    return this.account;
  }
  async currentAccount(): Promise<Account | null> {
    return this.account;
  }
  async signOut(): Promise<void> {
    this.account = null;
    this.listeners.forEach((l) => l(null));
  }
  onAccountChange(listener: (account: Account | null) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
