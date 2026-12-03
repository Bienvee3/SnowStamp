import { ProviderFailureError } from "@snowstamp/domain";

/** Rows asked for per request. A server may return fewer (Supabase caps responses), so paging stops only on an empty page. */
const PAGE_SIZE = 1000;

interface PageResult {
  readonly data: unknown;
  readonly error: { readonly message: string } | null;
}

/** Reads every row of an ordered query, page by page. */
export async function fetchAll<Row>(page: (from: number, to: number) => PromiseLike<PageResult>, what: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error !== null) {
      throw new ProviderFailureError(`Could not load ${what}: ${error.message}`);
    }
    const batch = data as Row[];
    if (batch.length === 0) {
      return rows;
    }
    rows.push(...batch);
  }
}
