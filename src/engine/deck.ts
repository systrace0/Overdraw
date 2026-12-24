import type { Card } from "./cards";
import { shuffle, type RandomState } from "./random";

/** Cards in play are in neither pile until they are discarded. */
export interface DeckState {
  /** The first card is drawn next. */
  readonly drawPile: readonly Card[];
  readonly discardPile: readonly Card[];
}

export type DrawResult =
  | { ok: true; card: Card; deck: DeckState; random: RandomState }
  | { ok: false; reason: "deckEmpty" };

/** Shuffles all given cards into a fresh draw pile, as at the start of a table. */
export function createShuffledDeck(
  cards: readonly Card[],
  random: RandomState,
): { deck: DeckState; random: RandomState } {
  const shuffled = shuffle(cards, random);
  return { deck: { drawPile: shuffled.items, discardPile: [] }, random: shuffled.random };
}

/** Draws the top card. An empty draw pile is first refilled from the shuffled discard pile. */
export function drawCard(deck: DeckState, random: RandomState): DrawResult {
  const source =
    deck.drawPile.length > 0 ? { deck, random } : createShuffledDeck(deck.discardPile, random);
  const [card, ...drawPile] = source.deck.drawPile;
  if (!card) {
    return { ok: false, reason: "deckEmpty" };
  }
  return { ok: true, card, deck: { ...source.deck, drawPile }, random: source.random };
}

export function discardCards(deck: DeckState, cards: readonly Card[]): DeckState {
  return { ...deck, discardPile: [...deck.discardPile, ...cards] };
}
