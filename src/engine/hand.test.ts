import { describe, expect, it } from "vitest";
import type { Card, Rank } from "./cards";
import { evaluateHand, type CountingRules } from "./hand";

const NORMAL: CountingRules = { faceCardValue: 10, bustLimit: 21 };

function hand(...ranks: Rank[]): Card[] {
  return ranks.map((rank, i) => ({ id: `test-${i}`, rank, suit: "spades" }));
}

function evaluate(cards: Card[], changes: Partial<CountingRules> = {}) {
  return evaluateHand(cards, { ...NORMAL, ...changes });
}

describe("evaluateHand", () => {
  it("counts number cards at face value", () => {
    const ranks: Rank[] = ["2", "3", "4", "5", "6", "7", "8", "9", "10"];
    const totals = ranks.map((rank) => evaluate(hand(rank)).total);
    expect(totals).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it.each<Rank>(["J", "Q", "K"])("counts %s as 10", (rank) => {
    expect(evaluate(hand(rank)).total).toBe(10);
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
    expect(evaluate(hand(...ranks))).toMatchObject({ total, isSoft, isBust: false });
  });

  it("does not bust at 21 but does at 22", () => {
    expect(evaluate(hand("K", "9", "2"))).toMatchObject({ total: 21, isBust: false });
    expect(evaluate(hand("K", "10", "2"))).toMatchObject({ total: 22, isBust: true });
  });

  it("busts when the hand is over 21 with every ace as 1", () => {
    const value = evaluate(hand("K", "Q", "A", "A"));
    expect(value).toMatchObject({ total: 22, isSoft: false, isBust: true });
  });

  it.each<Rank>(["10", "J", "Q", "K"])("treats an ace and %s as a natural in any order", (rank) => {
    expect(evaluate(hand("A", rank))).toMatchObject({ total: 21, isNatural: true });
    expect(evaluate(hand(rank, "A"))).toMatchObject({ total: 21, isNatural: true });
  });

  it("does not treat a three-card 21 or other two-card hands as a natural", () => {
    expect(evaluate(hand("A", "4", "6"))).toMatchObject({ total: 21, isNatural: false });
    expect(evaluate(hand("7", "7", "7"))).toMatchObject({ total: 21, isNatural: false });
    expect(evaluate(hand("A", "9")).isNatural).toBe(false);
    expect(evaluate(hand("K", "Q")).isNatural).toBe(false);
  });

  it.each<{ ranks: Rank[]; isComplete: boolean }>([
    { ranks: ["K", "10"], isComplete: false },
    { ranks: ["A", "K"], isComplete: true },
    { ranks: ["K", "10", "2"], isComplete: true },
  ])("is complete from 21 on: $ranks", ({ ranks, isComplete }) => {
    expect(evaluate(hand(...ranks)).isComplete).toBe(isComplete);
  });

  it("uses the given value for J, Q and K only", () => {
    const totalWith5 = (...ranks: Rank[]) => evaluate(hand(...ranks), { faceCardValue: 5 }).total;
    expect([totalWith5("J"), totalWith5("Q"), totalWith5("K")]).toEqual([5, 5, 5]);
    expect(totalWith5("10")).toBe(10);
    expect(evaluate(hand("A", "K"), { faceCardValue: 5 })).toMatchObject({
      total: 16,
      isSoft: true,
      isNatural: false,
    });
    expect(evaluate(hand("A", "10"), { faceCardValue: 5 }).isNatural).toBe(true);
  });

  it("busts only above a raised limit, but still counts an ace as 11 only up to 21", () => {
    const raised = { bustLimit: 23 };
    expect(evaluate(hand("K", "10", "3"), raised)).toMatchObject({ total: 23, isBust: false });
    expect(evaluate(hand("K", "10", "4"), raised)).toMatchObject({ total: 24, isBust: true });
    expect(evaluate(hand("A", "5", "6"), raised)).toMatchObject({ total: 12, isSoft: false });
  });
});
