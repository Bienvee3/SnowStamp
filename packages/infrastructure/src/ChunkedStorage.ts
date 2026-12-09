/** A key-value store with a size limit per value, such as the device's secure store. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** Characters per stored piece: below the 2,048-byte limit of the Android and iOS secure stores. */
export const CHUNK_SIZE = 1800;

/**
 * Stores values of any length in a store that only takes small ones, by splitting them into numbered pieces
 * (`key.0`, `key.1`, ...) next to a count under `key.n`. Writing a value first removes the pieces of the old one.
 */
export class ChunkedStorage implements KeyValueStore {
  constructor(
    private readonly store: KeyValueStore,
    private readonly chunkSize: number = CHUNK_SIZE,
  ) {}

  async getItem(key: string): Promise<string | null> {
    const count = await this.count(key);
    if (count === null) {
      return null;
    }
    const pieces = await Promise.all(Array.from({ length: count }, (_, i) => this.store.getItem(`${key}.${i}`)));
    // A missing piece means a write was interrupted: treat the value as absent rather than return half of it.
    return pieces.some((p) => p === null) ? null : pieces.join("");
  }

  async setItem(key: string, value: string): Promise<void> {
    await this.removeItem(key);
    const pieces: string[] = [];
    for (let i = 0; i < value.length; i += this.chunkSize) {
      pieces.push(value.slice(i, i + this.chunkSize));
    }
    await Promise.all(pieces.map((piece, i) => this.store.setItem(`${key}.${i}`, piece)));
    await this.store.setItem(`${key}.n`, String(pieces.length));
  }

  async removeItem(key: string): Promise<void> {
    const count = (await this.count(key)) ?? 0;
    await this.store.removeItem(`${key}.n`);
    await Promise.all(Array.from({ length: count }, (_, i) => this.store.removeItem(`${key}.${i}`)));
  }

  private async count(key: string): Promise<number | null> {
    const raw = await this.store.getItem(`${key}.n`);
    const count = raw === null ? NaN : Number(raw);
    return Number.isInteger(count) && count >= 0 ? count : null;
  }
}
