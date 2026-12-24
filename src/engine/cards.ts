export const SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export interface Card {
  /** Unique across both decks. Two cards may share rank and suit, but never an id. */
  readonly id: string;
  readonly rank: Rank;
  readonly suit: Suit;
}

/** The 26 cards the player starts a run with, unshuffled. */
export function createPlayerStartingCards(): Card[] {
  return createCards("player", ["spades", "hearts"]);
}

/** The dealer's standard 52 cards, unshuffled. */
export function createDealerCards(): Card[] {
  return createCards("dealer", SUITS);
}

/** Sorted by suit, then by rank with the ace first. Returns a new array. */
export function sortCards(cards: readonly Card[]): Card[] {
  return [...cards].sort(
    (a, b) =>
      SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) ||
      RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank),
  );
}

function createCards(owner: "player" | "dealer", suits: readonly Suit[]): Card[] {
  return suits.flatMap((suit) =>
    RANKS.map((rank) => ({ id: `${owner}-${suit}-${rank}`, rank, suit })),
  );
}
