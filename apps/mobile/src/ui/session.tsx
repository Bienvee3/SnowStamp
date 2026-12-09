import { type ReactNode, createContext, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import type { AccountDto } from "@snowstamp/application";
import { accounts, sessionRefresh } from "../services";

interface SessionState {
  /** False until the kept session has been read at start-up. */
  readonly ready: boolean;
  readonly account: AccountDto | null;
}

const SessionContext = createContext<SessionState>({ ready: false, account: null });

/** Tracks who is signed in for the whole app; nobody needs to be for browsing. */
export function SessionProvider({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ ready: false, account: null });

  useEffect(() => {
    let active = true;
    accounts.currentAccount().then(
      (account) => active && setState({ ready: true, account }),
      // An unreadable kept session behaves as signed out; signing in again replaces it.
      () => active && setState({ ready: true, account: null }),
    );
    const stop = accounts.onAccountChange((account) => setState({ ready: true, account }));
    return () => {
      active = false;
      stop();
    };
  }, []);

  useEffect(() => {
    if (AppState.currentState === "active") sessionRefresh.start();
    const subscription = AppState.addEventListener("change", (status) =>
      status === "active" ? sessionRefresh.start() : sessionRefresh.stop(),
    );
    return () => subscription.remove();
  }, []);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
