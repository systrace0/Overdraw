import type { Card } from "./cards";
import { JOKERS } from "./content/jokers";
import { TABLE_RULES, type TableRuleDefinition } from "./content/tableRules";
import { BEST_TOTAL, evaluateHand, type CountingRules, type HandValue } from "./hand";
import type { GameState, Participant } from "./state";

const FACE_CARD_VALUE = 10;
const DEALER_STANDS_ON = 17;

/** The rule of a table, by default the current one. Null if it has none. */
export function getTableRule(
  { tableRules, tableNumber }: GameState,
  table = tableNumber,
): TableRuleDefinition | null {
  const id = tableRules[table - 1];
  return id ? TABLE_RULES[id] : null;
}

/** Counts cards for one side, with the current table rule and the player's jokers. */
export function evaluateFor(state: GameState, who: Participant, cards: readonly Card[]): HandValue {
  return evaluateHand(cards, getCountingRules(state, who));
}

function getCountingRules(state: GameState, who: Participant): CountingRules {
  const faceCardValue = getTableRule(state)?.faceCardValue ?? FACE_CARD_VALUE;
  const raisedLimits =
    who === "player" ? state.jokers.map((id) => JOKERS[id].bustLimit ?? BEST_TOTAL) : [];
  return { faceCardValue, bustLimit: Math.max(BEST_TOTAL, ...raisedLimits) };
}

export function getDealerStandsOn(state: GameState): number {
  return getTableRule(state)?.dealerStandsOn ?? DEALER_STANDS_ON;
}

/** Whether the dealer's first card is dealt face down as well. The second one always is. */
export function isFirstDealerCardHidden(state: GameState): boolean {
  return getTableRule(state)?.hidesDealerCards ?? false;
}

/** The dealer cards that are face up. The UI must not show or count any others. */
export function getVisibleDealerCards(state: GameState): readonly Card[] {
  const { hand } = state;
  if (!hand) return [];
  if (hand.outcome) return hand.dealerCards;
  return isFirstDealerCardHidden(state) ? [] : hand.dealerCards.slice(0, 1);
}
