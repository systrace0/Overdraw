import { describe, expect, it } from "vitest";
import type { HandOutcome } from "../engine/state";
import { formatMissingCash, formatScore } from "./format";

const WIN: HandOutcome = {
  result: "win",
  isLostPush: false,
  isNatural: false,
  chips: 19,
  mult: 1,
  score: 19,
  jokerTriggers: [],
};

describe("formatScore", () => {
  it("shows only chips and mult without jokers", () => {
    expect(formatScore(WIN)).toBe("19 Chips × 1 = +19");
    expect(formatScore({ ...WIN, result: "push", mult: 0.5, score: 9 })).toBe(
      "19 Chips × 0,5 = +9",
    );
  });

  it("names each joker next to the number it changed", () => {
    const outcome: HandOutcome = {
      ...WIN,
      chips: 22,
      mult: 12,
      score: 264,
      jokerTriggers: [
        { jokerId: "safetyNet", effect: { type: "bustPrevented" } },
        { jokerId: "luckySeven", effect: { type: "multAdded", amount: 3 } },
        { jokerId: "highRoller", effect: { type: "doubleDownMult", mult: 3 } },
      ],
    };
    expect(formatScore(outcome)).toBe(
      "22 Chips (Sicherheitsnetz) × 12 (Glückssieben +3, High Roller ×3) = +264",
    );
  });
});

describe("formatMissingCash", () => {
  it("uses the singular for one Eurone", () => {
    expect(formatMissingCash(4, 5)).toBe("Dir fehlt 1 Eurone.");
    expect(formatMissingCash(3, 5)).toBe("Dir fehlen 2 Euronen.");
  });
});
