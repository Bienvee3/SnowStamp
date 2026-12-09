import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { errorMessage } from "../presentation/errors";
import { visitedKeys } from "../presentation/stamps";
import { passports } from "../services";
import { useSession } from "./session";

const NONE: ReadonlySet<string> = new Set();

/**
 * The signed-in user's stamped resorts and a toggle. Without an account the toggle opens sign-in instead; the list
 * and map stay usable by everyone.
 */
export function useStamps(): {
  readonly visited: ReadonlySet<string>;
  readonly pending: ReadonlySet<string>;
  readonly toggle: (key: string) => void;
} {
  const { account } = useSession();
  const [visited, setVisited] = useState<ReadonlySet<string>>(NONE);
  const [pending, setPending] = useState<ReadonlySet<string>>(NONE);

  useEffect(() => {
    if (account === null) {
      setVisited(NONE);
      return;
    }
    let active = true;
    passports.getPassport(account.id).then(
      (passport) => active && setVisited(visitedKeys(passport)),
      (error: unknown) => active && Alert.alert("No hemos cargado tus estaciones", errorMessage(error)),
    );
    return () => {
      active = false;
    };
  }, [account]);

  const toggle = useCallback(
    (key: string) => {
      if (account === null) {
        router.push("/entrar");
        return;
      }
      if (pending.has(key)) return;
      setPending((p) => new Set(p).add(key));
      const save = visited.has(key)
        ? passports.unstampResort(account.id, key)
        : passports.stampResort({ ownerId: account.id, resort: key });
      save
        .then(
          (passport) => setVisited(visitedKeys(passport)),
          (error: unknown) => Alert.alert("No se ha guardado", errorMessage(error)),
        )
        .finally(() =>
          setPending((p) => {
            const next = new Set(p);
            next.delete(key);
            return next;
          }),
        );
    },
    [account, pending, visited],
  );

  return { visited, pending, toggle };
}
