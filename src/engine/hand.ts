import type { Card, Rank } from "./cards";

/** A turn ends here, and no hand counts for more than this against the other side. */
export const BEST_TOTAL = 21;
/** Added to a total when an ace counts as 11 instead of 1. */
const SOFT_ACE_BONUS = 10;

/** How cards count for one side. Table rules and jokers can change it. */
export interface CountingRules {
  readonly faceCardValue: number;
  /** The highest total that is not a bust. */
  readonly bustLimit: number;
}

export interface HandValue {
  /** The best total: an ace counts as 11 unless that would exceed 21. */
  readonly total: number;
  /** Whether an ace currently counts as 11. */
  readonly isSoft: boolean;
  /** Whether the hand has 21 or more, so that its owner draws no more cards. */
  readonly isComplete: boolean;
  readonly isBust: boolean;
  /** Whether these are exactly two cards with a total of 21. */
  readonly isNatural: boolean;
}

export function evaluateHand(
  cards: readonly Card[],
  { faceCardValue, bustLimit }: CountingRules,
): HandValue {
  const hardTotal = cards.reduce((sum, card) => sum + hardValue(card.rank, faceCardValue), 0);
  const hasAce = cards.some((card) => card.rank === "A");
  // A second ace as 11 would always exceed 21, so at most one gets the bonus.
  const isSoft = hasAce && hardTotal + SOFT_ACE_BONUS <= BEST_TOTAL;
  const total = isSoft ? hardTotal + SOFT_ACE_BONUS : hardTotal;
  return {
    total,
    isSoft,
    isComplete: total >= BEST_TOTAL,
    isBust: total > bustLimit,
    isNatural: cards.length === 2 && total === BEST_TOTAL,
  };
}

/** Card value with aces as 1. */
function hardValue(rank: Rank, faceCardValue: number): number {
  switch (rank) {
    case "A":
      return 1;
    case "J":
    case "Q":
    case "K":
      return faceCardValue;
    default:
      return Number(rank);
  }
}
