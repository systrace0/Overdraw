import type { Card, Suit } from "../engine/cards";
import { JOKERS } from "../engine/content/jokers";
import type { HandOutcome, JokerEffect } from "../engine/state";

const SUIT_NAMES: Record<Suit, string> = {
  spades: "Pik",
  hearts: "Herz",
  diamonds: "Karo",
  clubs: "Kreuz",
};

export function formatCash(amount: number): string {
  return amount === 1 ? "1 Eurone" : `${amount} Euronen`;
}

/** Says how much is missing for a price above `cash`. */
export function formatMissingCash(cash: number, price: number): string {
  const missing = price - cash;
  return `Dir ${missing === 1 ? "fehlt" : "fehlen"} ${formatCash(missing)}.`;
}

/** For example "Herz 7". */
export function formatCard({ rank, suit }: Card): string {
  return `${SUIT_NAMES[suit]} ${rank}`;
}

/** Writes numbers like 0.5 the German way. */
export function formatNumber(value: number): string {
  return value.toLocaleString("de-DE");
}

/** What a joker just did, for example "+3 Mult". */
export function formatEffect(effect: JokerEffect): string {
  switch (effect.type) {
    case "bustPrevented":
      return "Gerettet!";
    case "multAdded":
      return `+${effect.amount} Mult`;
    case "doubleDownMult":
      return `Mult ×${effect.mult}`;
  }
}

/** How a score came together, for example "20 Chips × 8 (Lucky Seven +3, Double Down ×2) = +160". */
export function formatScore(outcome: HandOutcome): string {
  const { chips, baseMult, doubleDownMult, mult, score, jokerTriggers } = outcome;
  const chipJokers: string[] = [];
  const multParts = baseMult > 1 ? [`Blackjack ${baseMult}`] : [];
  for (const { jokerId, effect } of jokerTriggers) {
    const { name } = JOKERS[jokerId];
    if (effect.type === "bustPrevented") chipJokers.push(name);
    if (effect.type === "multAdded") multParts.push(`${name} +${effect.amount}`);
    if (effect.type === "doubleDownMult") multParts.push(`${name} ×${effect.mult}`);
  }
  const isNamed = jokerTriggers.some(({ effect }) => effect.type === "doubleDownMult");
  if (doubleDownMult > 1 && !isNamed) multParts.push(`Double Down ×${doubleDownMult}`);
  const list = (parts: string[]) => (parts.length > 0 ? ` (${parts.join(", ")})` : "");
  return `${chips} Chips${list(chipJokers)} × ${formatNumber(mult)}${list(multParts)} = +${score}`;
}
