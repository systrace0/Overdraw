import { JOKERS, type JokerId } from "./content/jokers";
import { BEST_TOTAL } from "./hand";
import { evaluateFor, getTableRule } from "./rules";
import type { GameState, HandOutcome, HandResult, HandState, JokerTrigger } from "./state";

const EXACT_21_BONUS_CHIPS = 10;
const NATURAL_MULT = 2;
const DOUBLE_DOWN_MULT = 2;
const PUSH_MULT = 0.5;

export function isPlayerNatural(state: GameState, hand: HandState): boolean {
  return !hand.hasSwapped && evaluateFor(state, "player", hand.playerCards).isNatural;
}

/** The jokers without which the player would be bust now. */
export function findPreventedBusts(state: GameState, hand: HandState): JokerTrigger[] {
  const { total, isBust } = evaluateFor(state, "player", hand.playerCards);
  if (isBust || total <= BEST_TOTAL) return [];
  return state.jokers
    .filter((id) => (JOKERS[id].bustLimit ?? BEST_TOTAL) >= total)
    .map((jokerId) => ({ jokerId, effect: { type: "bustPrevented" } }));
}

/** Compares both hands and scores the result. Call it once nobody draws any more cards. */
export function resolveHand(state: GameState, hand: HandState): HandOutcome {
  const compared = compareHands(state, hand);
  const isLostPush = compared === "push" && Boolean(getTableRule(state)?.dealerWinsPushes);
  const result = isLostPush ? "loss" : compared;
  const scored = scoreResult(state, hand, result);
  return {
    result,
    isLostPush,
    isNatural: isPlayerNatural(state, hand),
    ...scored,
    score: Math.floor(scored.chips * scored.mult),
  };
}

function compareHands(state: GameState, hand: HandState): HandResult {
  const player = evaluateFor(state, "player", hand.playerCards);
  const dealer = evaluateFor(state, "dealer", hand.dealerCards);
  if (player.isBust) return "loss";
  if (dealer.isBust) return "win";

  const playerNatural = isPlayerNatural(state, hand);
  if (playerNatural !== dealer.isNatural) return playerNatural ? "win" : "loss";
  // With a raised bust limit, a total above 21 still counts as 21.
  const playerTotal = Math.min(player.total, BEST_TOTAL);
  if (playerTotal === dealer.total) return "push";
  return playerTotal > dealer.total ? "win" : "loss";
}

function scoreResult(
  state: GameState,
  hand: HandState,
  result: HandResult,
): Pick<HandOutcome, "chips" | "baseMult" | "doubleDownMult" | "mult" | "jokerTriggers"> {
  if (result === "loss") {
    return { chips: 0, baseMult: 0, doubleDownMult: 1, mult: 0, jokerTriggers: [] };
  }

  const { total } = evaluateFor(state, "player", hand.playerCards);
  const preventedBusts = findPreventedBusts(state, hand);
  if (result === "push") {
    return {
      chips: total,
      baseMult: PUSH_MULT,
      doubleDownMult: 1,
      mult: PUSH_MULT,
      jokerTriggers: preventedBusts,
    };
  }

  // All added mult comes before anything that multiplies.
  const added = findAddedMult(state, hand);
  const doubleDown = hand.isDoubled ? findDoubleDownMult(state.jokers) : null;
  const baseMult = isPlayerNatural(state, hand) ? NATURAL_MULT : 1;
  const doubleDownMult = doubleDown?.mult ?? 1;
  const addedMult = added.reduce((sum, { amount }) => sum + amount, 0);
  return {
    chips: total === BEST_TOTAL ? total + EXACT_21_BONUS_CHIPS : total,
    baseMult,
    doubleDownMult,
    mult: (baseMult + addedMult) * doubleDownMult,
    jokerTriggers: [
      ...preventedBusts,
      ...added.map(({ jokerId, amount }): JokerTrigger => ({
        jokerId,
        effect: { type: "multAdded", amount },
      })),
      ...(doubleDown?.triggers ?? []),
    ],
  };
}

function findAddedMult({ jokers, winStreak }: GameState, { playerCards }: HandState) {
  return jokers
    .map((jokerId) => ({
      jokerId,
      amount: JOKERS[jokerId].addMult?.({ cards: playerCards, winStreak }) ?? 0,
    }))
    .filter(({ amount }) => amount > 0);
}

/** The mult of a won double down. The first joker that replaces it counts. */
function findDoubleDownMult(jokers: readonly JokerId[]): {
  mult: number;
  triggers: JokerTrigger[];
} {
  for (const jokerId of jokers) {
    const mult = JOKERS[jokerId].doubleDownMult;
    if (mult !== undefined) {
      return { mult, triggers: [{ jokerId, effect: { type: "doubleDownMult", mult } }] };
    }
  }
  return { mult: DOUBLE_DOWN_MULT, triggers: [] };
}
