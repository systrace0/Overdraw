import { describe, expect, it } from "vitest";
import type { Rank } from "../src/engine/cards";
import type { GameState } from "../src/engine/state";
import { createTestCards, createTestState, play } from "../src/engine/test-helpers";
import { playSimply, playWell, shop } from "./bot";

/** A dealt hand. The rest of the deck decides what can come next. */
function deal(player: readonly Rank[], dealer: readonly Rank[], rest: readonly Rank[]): GameState {
  const start = createTestState([...player, ...rest], dealer, { swapsLeft: 0 });
  return play(start, { type: "deal" }).state;
}

const MIXED: readonly Rank[] = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

describe("playWell", () => {
  it("stands on 20", () => {
    expect(playWell(deal(["K", "Q"], ["6", "10"], MIXED))).toEqual({ type: "stand" });
  });

  it("doubles down on 11 against a weak dealer card", () => {
    expect(playWell(deal(["6", "5"], ["6", "10"], ["10", "J", "Q", "K"]))).toEqual({
      type: "doubleDown",
    });
  });

  it("hits 16 only if the deck can still help", () => {
    expect(playWell(deal(["10", "6"], ["10", "10"], ["4", "5", "3"])).type).not.toBe("stand");
    expect(playWell(deal(["10", "6"], ["10", "10"], ["8", "9", "K"]))).toEqual({ type: "stand" });
  });

  it("swaps a card that ruins the hand", () => {
    const state = { ...deal(["10", "6"], ["10", "10"], ["10", "J", "Q", "K"]), swapsLeft: 1 };
    expect(playWell(state)).toEqual({ type: "swap", cardId: "player-1" });
  });

  it("does not look at the hole card or at the order of the deck", () => {
    const state = deal(["10", "4"], ["9", "10"], MIXED);
    const { hand } = state;
    const [visible] = hand?.dealerCards ?? [];
    if (!hand || !visible) throw new Error("The hand was not dealt");
    const decisions = (["2", "7", "A"] as const).flatMap((holeRank) =>
      [state.playerDeck.drawPile, state.playerDeck.drawPile.toReversed()].map((drawPile) =>
        playWell({
          ...state,
          playerDeck: { ...state.playerDeck, drawPile },
          hand: { ...hand, dealerCards: [visible, ...createTestCards("dealer", [holeRank])] },
        }),
      ),
    );
    expect(new Set(decisions.map((action) => JSON.stringify(action))).size).toBe(1);
  });
});

it("a beginner hits below 17 and stands from there on", () => {
  expect(playSimply(deal(["10", "6"], ["6", "10"], MIXED))).toEqual({ type: "hit" });
  expect(playSimply(deal(["10", "7"], ["6", "10"], MIXED))).toEqual({ type: "stand" });
});

it("spends money only on what the plan allows", () => {
  const state = createTestState([], [], {
    phase: "shop",
    cash: 8,
    jokerOffers: ["safetyNet", "luckySeven"],
  });
  expect(shop(state, { buysJokers: true, removesCards: true })).toEqual({
    type: "buyJoker",
    jokerId: "safetyNet",
  });
  expect(shop(state, { buysJokers: false, removesCards: true })).toEqual({
    type: "removeCard",
    cardId: "player-spades-6",
  });
  expect(shop(state, { buysJokers: false, removesCards: false })).toEqual({ type: "leaveShop" });
});
