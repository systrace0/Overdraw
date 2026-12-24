import { describe, expect, it } from "vitest";
import { createPlayerStartingCards, type Card } from "./cards";
import { createShuffledDeck, discardCards, drawCard, type DeckState } from "./deck";
import { createRandomStreams, type RandomState } from "./random";

const cards = createPlayerStartingCards();
const random = createRandomStreams("seed").playerDeck;

function sortedIds(list: readonly Card[]) {
  return list.map((card) => card.id).sort();
}

function drawOrThrow(deck: DeckState, state: RandomState) {
  const result = drawCard(deck, state);
  if (!result.ok) throw new Error(result.reason);
  return result;
}

describe("createShuffledDeck", () => {
  it("puts every card into the draw pile exactly once", () => {
    const { deck } = createShuffledDeck(cards, random);
    expect(deck.drawPile).not.toEqual(cards);
    expect(sortedIds(deck.drawPile)).toEqual(sortedIds(cards));
    expect(deck.discardPile).toEqual([]);
  });

  it("gives a new order when shuffled again for the next table", () => {
    const first = createShuffledDeck(cards, random);
    const second = createShuffledDeck(cards, first.random);
    expect(second.deck.drawPile).not.toEqual(first.deck.drawPile);
  });
});

describe("drawCard", () => {
  it("draws the top card without using randomness or changing its input", () => {
    const deck: DeckState = { drawPile: cards.slice(0, 3), discardPile: cards.slice(3, 5) };
    const before = structuredClone(deck);
    expect(drawCard(deck, random)).toEqual({
      ok: true,
      card: cards[0],
      deck: { drawPile: cards.slice(1, 3), discardPile: cards.slice(3, 5) },
      random,
    });
    expect(deck).toEqual(before);
  });

  it("can draw the last card without reshuffling", () => {
    const deck: DeckState = { drawPile: cards.slice(0, 1), discardPile: cards.slice(1, 5) };
    const result = drawOrThrow(deck, random);
    expect(result.card).toEqual(cards[0]);
    expect(result.deck).toEqual({ drawPile: [], discardPile: cards.slice(1, 5) });
  });

  it("shuffles the discard pile back in when the draw pile is empty", () => {
    const deck: DeckState = { drawPile: [], discardPile: cards };
    const result = drawOrThrow(deck, random);
    const drawnOrder = [result.card, ...result.deck.drawPile];
    expect(drawnOrder).not.toEqual(cards);
    expect(sortedIds(drawnOrder)).toEqual(sortedIds(cards));
    expect(result.deck.discardPile).toEqual([]);
    expect(result.random).not.toEqual(random);
    expect(deck).toEqual({ drawPile: [], discardPile: cards });
  });

  it("returns a typed result when both piles are empty", () => {
    expect(drawCard({ drawPile: [], discardPile: [] }, random)).toEqual({
      ok: false,
      reason: "deckEmpty",
    });
  });

  it("draws the same cards after a JSON round trip, including a reshuffle", () => {
    function drawMany(start: { deck: DeckState; random: RandomState }, count: number) {
      const drawn: Card[] = [];
      let current = start;
      for (let i = 0; i < count; i++) {
        const result = drawOrThrow(current.deck, current.random);
        drawn.push(result.card);
        current = { deck: discardCards(result.deck, [result.card]), random: result.random };
      }
      return { drawn, deck: current.deck, random: current.random };
    }
    const { deck, random: midway } = drawMany(createShuffledDeck(cards, random), 10);
    const saved = { deck, random: midway };
    const restored = JSON.parse(JSON.stringify(saved)) as typeof saved;
    expect(drawMany(restored, 30)).toEqual(drawMany(saved, 30));
  });
});

describe("discardCards", () => {
  it("adds the cards to the discard pile without changing its input", () => {
    const deck: DeckState = { drawPile: cards.slice(0, 2), discardPile: cards.slice(2, 3) };
    const before = structuredClone(deck);
    expect(discardCards(deck, cards.slice(3, 5))).toEqual({
      drawPile: cards.slice(0, 2),
      discardPile: cards.slice(2, 5),
    });
    expect(deck).toEqual(before);
  });
});
