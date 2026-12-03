import { describe, expect, it } from "vitest";
import { ProviderFailureError } from "@snowstamp/domain";
import { fetchAll } from "../../src/supabase/fetchAll.js";

describe("fetchAll", () => {
  it("keeps asking from the next row until a page is empty, even when the server caps pages below the size asked", async () => {
    const all = [1, 2, 3, 4, 5];
    const asked: Array<[number, number]> = [];
    const rows = await fetchAll<number>(async (from, to) => {
      asked.push([from, to]);
      return { data: all.slice(from, from + 2), error: null };
    }, "numbers");
    expect(rows).toEqual(all);
    expect(asked.map(([from]) => from)).toEqual([0, 2, 4, 5]);
  });

  it("raises a provider failure when a page fails", async () => {
    const failing = async () => ({ data: null, error: { message: "permission denied" } });
    await expect(fetchAll(failing, "resorts")).rejects.toThrow(new ProviderFailureError("Could not load resorts: permission denied"));
  });
});
