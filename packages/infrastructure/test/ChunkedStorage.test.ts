import { describe, expect, it } from "vitest";
import { ChunkedStorage, type KeyValueStore } from "../src/ChunkedStorage.js";

/** A store that, like the phone's secure store, refuses values over a size limit. */
class LimitedStore implements KeyValueStore {
  readonly items = new Map<string, string>();
  constructor(private readonly limit: number) {}
  async getItem(key: string): Promise<string | null> {
    return this.items.get(key) ?? null;
  }
  async setItem(key: string, value: string): Promise<void> {
    if (value.length > this.limit) throw new Error(`value over ${this.limit}`);
    this.items.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.items.delete(key);
  }
}

describe("ChunkedStorage", () => {
  it("stores and reads back a value longer than the store allows", async () => {
    const store = new LimitedStore(4);
    const storage = new ChunkedStorage(store, 4);

    await storage.setItem("session", "abcdefghij");

    expect(await storage.getItem("session")).toBe("abcdefghij");
    expect([...store.items.keys()].sort()).toEqual(["session.0", "session.1", "session.2", "session.n"]);
  });

  it("returns null for a key never written", async () => {
    expect(await new ChunkedStorage(new LimitedStore(4), 4).getItem("session")).toBeNull();
  });

  it("drops the pieces of a longer old value when a shorter one is written", async () => {
    const store = new LimitedStore(4);
    const storage = new ChunkedStorage(store, 4);

    await storage.setItem("session", "abcdefghij");
    await storage.setItem("session", "xy");

    expect(await storage.getItem("session")).toBe("xy");
    expect([...store.items.keys()].sort()).toEqual(["session.0", "session.n"]);
  });

  it("removes every piece", async () => {
    const store = new LimitedStore(4);
    const storage = new ChunkedStorage(store, 4);
    await storage.setItem("session", "abcdefghij");

    await storage.removeItem("session");

    expect(store.items.size).toBe(0);
    expect(await storage.getItem("session")).toBeNull();
  });

  it("treats a value with a missing piece or a corrupt count as absent", async () => {
    const store = new LimitedStore(4);
    const storage = new ChunkedStorage(store, 4);
    await storage.setItem("session", "abcdefghij");

    store.items.delete("session.1");
    expect(await storage.getItem("session")).toBeNull();

    store.items.set("session.n", "many");
    expect(await storage.getItem("session")).toBeNull();
  });

  it("stores an empty value", async () => {
    const storage = new ChunkedStorage(new LimitedStore(4), 4);
    await storage.setItem("session", "");
    expect(await storage.getItem("session")).toBe("");
  });

  it("uses pieces that fit the phone's secure store by default", async () => {
    const store = new LimitedStore(2048);
    const storage = new ChunkedStorage(store);
    const session = "x".repeat(5000);

    await storage.setItem("session", session);

    expect(await storage.getItem("session")).toBe(session);
  });
});
