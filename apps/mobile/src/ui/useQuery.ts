import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../presentation/errors";

export type QueryState<T> =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly message: string }
  | { readonly status: "ready"; readonly data: T };

/** Runs a read-only query on mount, with a retry. Errors go through the central error mapping. */
export function useQuery<T>(load: () => Promise<T>): { readonly state: QueryState<T>; readonly retry: () => void } {
  const [state, setState] = useState<QueryState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    load().then(
      (data) => active && setState({ status: "ready", data }),
      (error: unknown) => active && setState({ status: "error", message: errorMessage(error) }),
    );
    return () => {
      active = false;
    };
    // `load` is recreated on each render; the attempt counter is what triggers a reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
