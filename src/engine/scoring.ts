import { evaluateHand } from "./hand";
import type { HandOutcome, HandResult, HandState } from "./state";

const EXACT_21_BONUS_CHIPS = 10;
const NATURAL_MULT = 2;
const DOUBLE_DOWN_MULT = 2;
const PUSH_MULT = 0.5;

export function isPlayerNatural(hand: HandState): boolean {
  return !hand.hasSwapped && evaluateHand(hand.playerCards).isNatural;
}

/** Compares both hands and scores the result. Call it once nobody draws any more cards. */
export function resolveHand(hand: HandState): HandOutcome {
  const result = compareHands(hand);
  const isNatural = isPlayerNatural(hand);
  const { chips, mult } = baseValues(hand, result, isNatural);
  return { result, isNatural, chips, mult, score: Math.floor(chips * mult) };
}

function compareHands(hand: HandState): HandResult {
  const player = evaluateHand(hand.playerCards);
  const dealer = evaluateHand(hand.dealerCards);
  if (player.isBust) return "loss";
  if (dealer.isBust) return "win";

  const playerNatural = isPlayerNatural(hand);
  if (playerNatural !== dealer.isNatural) return playerNatural ? "win" : "loss";
  if (player.total === dealer.total) return "push";
  return player.total > dealer.total ? "win" : "loss";
}

function baseValues(
  hand: HandState,
  result: HandResult,
  isNatural: boolean,
): { chips: number; mult: number } {
  const { total } = evaluateHand(hand.playerCards);
  switch (result) {
    case "loss":
      return { chips: 0, mult: 0 };
    case "push":
      return { chips: total, mult: PUSH_MULT };
    case "win":
      return {
        chips: total === 21 ? total + EXACT_21_BONUS_CHIPS : total,
        mult: (isNatural ? NATURAL_MULT : 1) * (hand.isDoubled ? DOUBLE_DOWN_MULT : 1),
      };
  }
}
