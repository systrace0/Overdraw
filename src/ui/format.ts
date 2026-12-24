import type { Card, Suit } from "../engine/cards";

const SUIT_NAMES: Record<Suit, string> = {
  spades: "Pik",
  hearts: "Herz",
  diamonds: "Karo",
  clubs: "Kreuz",
};

export function formatCash(amount: number): string {
  return amount === 1 ? "1 Eurone" : `${amount} Euronen`;
}

/** For example "Herz 7". */
export function formatCard({ rank, suit }: Card): string {
  return `${SUIT_NAMES[suit]} ${rank}`;
}

/** Writes numbers like 0.5 the German way. */
export function formatNumber(value: number): string {
  return value.toLocaleString("de-DE");
}
