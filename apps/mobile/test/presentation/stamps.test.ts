import { describe, expect, it } from "vitest";
import { stampButton, visitedKeys } from "../../src/presentation/stamps";

describe("visitedKeys", () => {
  it("collects the stamped resort keys", () => {
    const keys = visitedKeys({
      ownerId: "u",
      stamps: [
        { resort: "es-astun", visitedOn: null },
        { resort: "ad-grandvalira", visitedOn: null },
      ],
    });
    expect(keys.has("es-astun")).toBe(true);
    expect(keys.has("es-formigal")).toBe(false);
    expect(keys.size).toBe(2);
  });
});

describe("stampButton", () => {
  it("offers to mark a resort not yet visited", () => {
    expect(stampButton("Astún", false)).toEqual({ label: "Estuve aquí", accessibilityLabel: "Marcar Astún como visitada" });
  });

  it("shows a visited resort as stamped and offers to undo it", () => {
    expect(stampButton("Astún", true)).toEqual({
      label: "✓ Estuve",
      accessibilityLabel: "Quitar Astún de tus estaciones visitadas",
    });
  });
});
