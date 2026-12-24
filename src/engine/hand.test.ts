import { describe, expect, it } from "vitest";
import type { Card, Rank } from "./cards";
import { evaluateHand } from "./hand";

function hand(...ranks: Rank[]): Card[] {
  return ranks.map((rank, i) => ({ id: `test-${i}`, rank, suit: "spades" }));
}

describe("evaluateHand", () => {
  it("counts number cards at face value", () => {
    const ranks: Rank[] = ["2", "3", "4", "5", "6", "7", "8", "9", "10"];
    const totals = ranks.map((rank) => evaluateHand(hand(rank)).total);
    expect(totals).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it.each<Rank>(["J", "Q", "K"])("counts %s as 10", (rank) => {
    expect(evaluateHand(hand(rank)).total).toBe(10);
  });

  it.each<{ name: string; ranks: Rank[]; total: number; isSoft: boolean }>([
    { name: "an ace as 11 when that fits", ranks: ["A", "6"], total: 17, isSoft: true },
    { name: "an ace as 1 when 11 would bust", ranks: ["A", "6", "10"], total: 17, isSoft: false },
    { name: "an ace as 11 to reach exactly 21", ranks: ["A", "4", "6"], total: 21, isSoft: true },
    { name: "an ace as 1 at a soft total of 22", ranks: ["A", "5", "6"], total: 12, isSoft: false },
    { name: "only one of two aces as 11", ranks: ["A", "A"], total: 12, isSoft: true },
    { name: "one of three aces as 11", ranks: ["A", "A", "A", "8"], total: 21, isSoft: true },
    { name: "all aces as 1 if needed", ranks: ["A", "A", "K", "9"], total: 21, isSoft: false },
    { name: "a hand without aces as hard", ranks: ["10", "7"], total: 17, isSoft: false },
  ])("counts $name", ({ ranks, total, isSoft }) => {
    expect(evaluateHand(hand(...ranks))).toMatchObject({ total, isSoft, isBust: false });
  });

  it("does not bust at 21 but does at 22", () => {
    expect(evaluateHand(hand("K", "9", "2"))).toMatchObject({ total: 21, isBust: false });
    expect(evaluateHand(hand("K", "10", "2"))).toMatchObject({ total: 22, isBust: true });
  });

  it("busts when the hand is over 21 with every ace as 1", () => {
    const value = evaluateHand(hand("K", "Q", "A", "A"));
    expect(value).toMatchObject({ total: 22, isSoft: false, isBust: true });
  });

  it.each<Rank>(["10", "J", "Q", "K"])("treats an ace and %s as a natural in any order", (rank) => {
    expect(evaluateHand(hand("A", rank))).toMatchObject({ total: 21, isNatural: true });
    expect(evaluateHand(hand(rank, "A"))).toMatchObject({ total: 21, isNatural: true });
  });

  it("does not treat a three-card 21 or other two-card hands as a natural", () => {
    expect(evaluateHand(hand("A", "4", "6"))).toMatchObject({ total: 21, isNatural: false });
    expect(evaluateHand(hand("7", "7", "7"))).toMatchObject({ total: 21, isNatural: false });
    expect(evaluateHand(hand("A", "9")).isNatural).toBe(false);
    expect(evaluateHand(hand("K", "Q")).isNatural).toBe(false);
  });
});
