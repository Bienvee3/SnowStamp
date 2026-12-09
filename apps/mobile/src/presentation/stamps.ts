import type { PassportDto } from "@snowstamp/application";

/** Keys of the stamped resorts, for quick lookups while drawing the list and the map. */
export function visitedKeys(passport: PassportDto): ReadonlySet<string> {
  return new Set(passport.stamps.map((s) => s.resort));
}

export interface StampButton {
  readonly label: string;
  readonly accessibilityLabel: string;
}

/** Text of a resort's stamp toggle: the action when not visited, the state when visited. */
export function stampButton(resortName: string, visited: boolean): StampButton {
  return visited
    ? { label: "✓ Estuve", accessibilityLabel: `Quitar ${resortName} de tus estaciones visitadas` }
    : { label: "Estuve aquí", accessibilityLabel: `Marcar ${resortName} como visitada` };
}
