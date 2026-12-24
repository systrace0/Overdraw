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

/** How a score came together, for example "19 Chips × 4 (Glückssieben +3) = +76". */
export function formatScore({ chips, mult, score, jokerTriggers }: HandOutcome): string {
  const chipJokers: string[] = [];
  const multJokers: string[] = [];
  for (const { jokerId, effect } of jokerTriggers) {
    const { name } = JOKERS[jokerId];
    if (effect.type === "bustPrevented") chipJokers.push(name);
    if (effect.type === "multAdded") multJokers.push(`${name} +${effect.amount}`);
    if (effect.type === "doubleDownMult") multJokers.push(`${name} ×${effect.mult}`);
  }
  const list = (jokers: string[]) => (jokers.length > 0 ? ` (${jokers.join(", ")})` : "");
  return `${chips} Chips${list(chipJokers)} × ${formatNumber(mult)}${list(multJokers)} = +${score}`;
}
