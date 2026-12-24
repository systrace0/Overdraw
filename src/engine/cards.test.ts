import { describe, expect, it } from "vitest";
import { createDealerCards, createPlayerStartingCards } from "./cards";

describe("starting cards", () => {
  it("gives the player 26 different cards, spades and hearts", () => {
    const cards = createPlayerStartingCards();
    expect(cards).toHaveLength(26);
    expect(new Set(cards.map((card) => `${card.rank} ${card.suit}`)).size).toBe(26);
    expect(new Set(cards.map((card) => card.suit))).toEqual(new Set(["spades", "hearts"]));
  });

  it("gives the dealer 52 different cards in four suits", () => {
    const cards = createDealerCards();
    expect(cards).toHaveLength(52);
    expect(new Set(cards.map((card) => `${card.rank} ${card.suit}`)).size).toBe(52);
    expect(new Set(cards.map((card) => card.suit)).size).toBe(4);
  });

  it("gives every card a unique id, also across both decks", () => {
    const ids = [...createPlayerStartingCards(), ...createDealerCards()].map((card) => card.id);
    expect(new Set(ids).size).toBe(78);
  });
});
