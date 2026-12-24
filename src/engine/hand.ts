import type { Card, Rank } from "./cards";

const MAX_TOTAL = 21;
/** Added to a total when an ace counts as 11 instead of 1. */
const SOFT_ACE_BONUS = 10;

export interface HandValue {
  /** The best total: an ace counts as 11 unless that would bust. */
  readonly total: number;
  /** Whether an ace currently counts as 11. */
  readonly isSoft: boolean;
  readonly isBust: boolean;
  /** Whether these are exactly two cards, an ace and a 10-value card. */
  readonly isNatural: boolean;
}

export function evaluateHand(cards: readonly Card[]): HandValue {
  const hardTotal = cards.reduce((sum, card) => sum + hardValue(card.rank), 0);
  const hasAce = cards.some((card) => card.rank === "A");
  // A second ace as 11 would always bust, so at most one gets the bonus.
  const isSoft = hasAce && hardTotal + SOFT_ACE_BONUS <= MAX_TOTAL;
  const total = isSoft ? hardTotal + SOFT_ACE_BONUS : hardTotal;
  return {
    total,
    isSoft,
    isBust: total > MAX_TOTAL,
    isNatural: cards.length === 2 && total === MAX_TOTAL,
  };
}

/** Card value with aces as 1. */
function hardValue(rank: Rank): number {
  switch (rank) {
    case "A":
      return 1;
    case "J":
    case "Q":
    case "K":
      return 10;
    default:
      return Number(rank);
  }
}
