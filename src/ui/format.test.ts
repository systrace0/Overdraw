import { describe, expect, it } from "vitest";
import type { HandOutcome } from "../engine/state";
import { formatEffect, formatMissingCash, formatScore } from "./format";

const WIN: HandOutcome = {
  result: "win",
  isLostPush: false,
  isNatural: false,
  chips: 19,
  baseMult: 1,
  doubleDownMult: 1,
  mult: 1,
  score: 19,
  jokerTriggers: [],
};

describe("formatScore", () => {
  it("shows only chips and mult without jokers", () => {
    expect(formatScore(WIN)).toBe("19 Chips × 1 = +19");
    expect(formatScore({ ...WIN, result: "push", baseMult: 0.5, mult: 0.5, score: 9 })).toBe(
      "19 Chips × 0,5 = +9",
    );
  });

  it("names each joker next to the number it changed", () => {
    const outcome: HandOutcome = {
      ...WIN,
      chips: 22,
      doubleDownMult: 3,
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

describe("formatScore for mult that does not come from a joker", () => {
  const SEVEN = { jokerId: "luckySeven", effect: { type: "multAdded", amount: 3 } } as const;

  it("names a normal double down after the added mult", () => {
    const outcome = { ...WIN, chips: 20, doubleDownMult: 2, mult: 8, score: 160 };
    expect(formatScore({ ...outcome, jokerTriggers: [SEVEN] })).toBe(
      "20 Chips × 8 (Glückssieben +3, Verdoppelt ×2) = +160",
    );
  });

  it("names a natural before the added mult", () => {
    const outcome = { ...WIN, isNatural: true, chips: 31, baseMult: 2, mult: 4, score: 124 };
    const streak = { jokerId: "hotStreak", effect: { type: "multAdded", amount: 2 } } as const;
    expect(formatScore({ ...outcome, jokerTriggers: [streak] })).toBe(
      "31 Chips × 4 (Blackjack 2, Glückssträhne +2) = +124",
    );
  });
});

describe("formatEffect", () => {
  it("describes every effect", () => {
    expect(formatEffect({ type: "bustPrevented" })).toBe("Gerettet!");
    expect(formatEffect({ type: "multAdded", amount: 3 })).toBe("+3 Mult");
    expect(formatEffect({ type: "doubleDownMult", mult: 3 })).toBe("Mult ×3");
  });
});

describe("formatMissingCash", () => {
  it("uses the singular for one Eurone", () => {
    expect(formatMissingCash(4, 5)).toBe("Dir fehlt 1 Eurone.");
    expect(formatMissingCash(3, 5)).toBe("Dir fehlen 2 Euronen.");
  });
});
