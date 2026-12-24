import { getAllowedActions, type Action } from "../src/engine/actions";
import { createDealerCards, type Card, type Rank } from "../src/engine/cards";
import { evaluateFor, getDealerStandsOn, getVisibleDealerCards } from "../src/engine/rules";
import { resolveHand } from "../src/engine/scoring";
import { getBuyError } from "../src/engine/shop";
import type { GameState, HandState } from "../src/engine/state";

/** Chooses the next action. It must use only what a player can see or remember. */
export type Bot = (state: GameState) => Action;

/** Plays like somebody new to the game: hits below 17, never swaps or doubles down. */
export function playSimply(state: GameState): Action {
  const { total } = evaluateFor(state, "player", state.hand?.playerCards ?? []);
  return { type: total < 17 ? "hit" : "stand" };
}

/** Plays like somebody who knows the odds: takes the action with the highest expected score. */
export function playWell(state: GameState): Action {
  const { hand } = state;
  if (!hand) throw new Error("There is no hand to play");
  const allowed = getAllowedActions(state);
  const situation = createSituation(state, hand);
  let best: Action = { type: "stand" };
  let bestValue = getStandValue(situation, hand.playerCards);
  const consider = (action: Action, value: number) => {
    // A tiny gain is only a rounding error.
    if (value <= bestValue + 1e-9) return;
    best = action;
    bestValue = value;
  };

  consider({ type: "hit" }, getHitValue(situation, hand.playerCards, LOOKAHEAD));
  if (allowed.includes("doubleDown")) {
    const doubled = { ...situation, hand: { ...hand, isDoubled: true }, known: new Map() };
    consider({ type: "doubleDown" }, getHitValue(doubled, hand.playerCards, 1));
  }
  if (allowed.includes("swap")) {
    // A swap is gone afterwards, so it has to be worth more than a normal move.
    const swapped = { ...situation, hand: { ...hand, hasSwapped: true }, known: new Map() };
    for (const card of hand.playerCards) {
      const kept = hand.playerCards.filter(({ id }) => id !== card.id);
      const value = getHitValue(swapped, kept, 2) - SWAP_COST;
      consider({ type: "swap", cardId: card.id }, value);
    }
  }
  return best;
}

/** How many cards the bot thinks ahead. With 2, it wins about 2 % fewer runs. */
const LOOKAHEAD = 3;
/** In points. Any value up to 1 wins about equally often, and higher ones win less. */
const SWAP_COST = 1;

/** Everything that stays the same while the bot thinks about one decision. */
interface Situation {
  readonly state: GameState;
  readonly hand: HandState;
  /** One card for each rank that can come next. The player knows their deck and the discards. */
  readonly drawable: readonly DrawableRank[];
  /** Values that were already worked out for this decision. */
  readonly known: Map<string, number>;
  readonly dealerHands: readonly DealerHand[];
}

interface DrawableRank {
  readonly card: Card;
  readonly chance: number;
}

/** One way the dealer's hand can end. */
interface DealerHand {
  readonly cards: readonly Card[];
  readonly chance: number;
}

function createSituation(state: GameState, hand: HandState): Situation {
  const { drawPile, discardPile } = state.playerDeck;
  return {
    state,
    hand,
    drawable: groupByRank(drawPile.length > 0 ? drawPile : discardPile),
    known: new Map(),
    dealerHands: getDealerHands(state),
  };
}

/** The expected score of a finished turn. */
function getStandValue({ state, hand, dealerHands }: Situation, cards: readonly Card[]): number {
  const missing = state.targetScore - state.score;
  const scores = getScores(state, hand, cards, dealerHands);
  // Points above the target are worth nothing.
  return dealerHands.reduce(
    (sum, { chance }, i) => sum + chance * Math.min(scores[i] ?? 0, missing),
    0,
  );
}

/** The expected score after one more card, with up to `depth` cards in total. */
function getHitValue(situation: Situation, cards: readonly Card[], depth: number): number {
  const { state, drawable, hand, known } = situation;
  const key = `${depth} ${rankKey(cards)}`;
  const knownValue = known.get(key);
  if (knownValue !== undefined) return knownValue;
  let sum = 0;
  for (const { card, chance } of drawable) {
    const next = [...cards, card];
    const { isComplete } = evaluateFor(state, "player", next);
    let value = getStandValue(situation, next);
    if (depth > 1 && !isComplete && !hand.isDoubled) {
      value = Math.max(value, getHitValue(situation, next, depth - 1));
    }
    sum += chance * value;
  }
  known.set(key, sum);
  return sum;
}

/** One card for each rank, with its number. No rule looks at suits so far. */
function groupByRank(cards: readonly Card[]): DrawableRank[] {
  const groups = Map.groupBy(cards, ({ rank }) => rank);
  return [...groups.values()].flatMap(([card, ...others]) =>
    card ? [{ card, chance: (1 + others.length) / cards.length }] : [],
  );
}

/** Many hands come up again and again, and scoring them takes most of the time. */
const scoreCache = new Map<string, readonly number[]>();

/** What the engine gives for these cards against each hand of the dealer. */
function getScores(
  state: GameState,
  hand: HandState,
  cards: readonly Card[],
  dealerHands: readonly DealerHand[],
): readonly number[] {
  const key = [
    getDealerKey(state),
    state.jokers,
    state.winStreak,
    hand.isDoubled,
    hand.hasSwapped,
    rankKey(cards),
  ].join("|");
  let scores = scoreCache.get(key);
  if (!scores) {
    scores = dealerHands.map(
      (dealer) =>
        resolveHand(state, { ...hand, playerCards: cards, dealerCards: dealer.cards }).score,
    );
    scoreCache.set(key, scores);
  }
  return scores;
}

const dealerCache = new Map<string, readonly DealerHand[]>();

/** All ways the dealer can end, from the cards the player can see. */
function getDealerHands(state: GameState): readonly DealerHand[] {
  const key = getDealerKey(state);
  let hands = dealerCache.get(key);
  if (!hands) {
    hands = findDealerHands(state, getVisibleDealerCards(state));
    dealerCache.set(key, hands);
  }
  return hands;
}

function getDealerKey(state: GameState): string {
  return `${state.tableRules[state.tableNumber - 1]} ${rankKey(getVisibleDealerCards(state))}`;
}

/** Each draw comes from a full deck. The few cards that are gone make almost no difference. */
function findDealerHands(state: GameState, visible: readonly Card[]): DealerHand[] {
  const deck = createDealerCards().filter(({ suit }) => suit === "spades");
  const finished = new Map<string, DealerHand>();
  let open = new Map([["", { cards: visible, chance: 1 }]]);
  while (open.size > 0) {
    const next = new Map<string, DealerHand>();
    for (const { cards, chance } of open.values()) {
      const { total, isBust, isNatural } = evaluateFor(state, "dealer", cards);
      if (cards.length >= 2 && total >= getDealerStandsOn(state)) {
        // Hands that compare the same way are one case.
        addChance(finished, isBust ? "bust" : `${total} ${isNatural}`, cards, chance);
        continue;
      }
      for (const card of deck) {
        const drawn = [...cards, card];
        addChance(next, String(rankKey(drawn)), drawn, chance / deck.length);
      }
    }
    open = next;
  }
  return [...finished.values()];
}

function addChance(
  hands: Map<string, DealerHand>,
  key: string,
  cards: readonly Card[],
  chance: number,
) {
  const known = hands.get(key);
  hands.set(key, { cards: known?.cards ?? cards, chance: (known?.chance ?? 0) + chance });
}

/** The same number for the same ranks in any order: one decimal digit counts each rank. */
function rankKey(cards: readonly Card[]): number {
  return cards.reduce((key, { rank }) => key + 10 ** RANK_DIGITS[rank], 0);
}

const RANK_DIGITS: Readonly<Record<Rank, number>> = {
  A: 0,
  "2": 1,
  "3": 2,
  "4": 3,
  "5": 4,
  "6": 5,
  "7": 6,
  "8": 7,
  "9": 8,
  "10": 9,
  J: 10,
  Q: 11,
  K: 12,
};

/** How a bot spends its Euronen. */
export interface ShopPlan {
  /** Takes the first offer it can afford. Offers come in random order. */
  readonly buysJokers: boolean;
  readonly removesCards: boolean;
}

/** Cards that make a bust likely and rarely lead to a good total, the worst one first. */
const WEAK_RANKS = ["6", "5", "4"];

export function shop(state: GameState, { buysJokers, removesCards }: ShopPlan): Action {
  if (buysJokers) {
    const jokerId = state.jokerOffers.find((id) => id !== null && !getBuyError(state, id));
    if (jokerId) return { type: "buyJoker", jokerId };
  }
  if (removesCards && getAllowedActions(state).includes("removeCard")) {
    for (const rank of WEAK_RANKS) {
      const card = state.ownedCards.find((owned) => owned.rank === rank);
      if (card) return { type: "removeCard", cardId: card.id };
    }
  }
  return { type: "leaveShop" };
}
