import type { Card } from "./cards";
import type { JokerId } from "./content/jokers";
import { discardCards, drawCard } from "./deck";
import { evaluateFor, getDealerStandsOn, isFirstDealerCardHidden } from "./rules";
import { findPreventedBusts, isPlayerNatural, resolveHand } from "./scoring";
import {
  buyJoker,
  enterShop,
  getAnyBuyError,
  getRemovalError,
  getRespinError,
  removeCard,
  respin,
} from "./shop";
import {
  createTable,
  TABLE_COUNT,
  type GameState,
  type HandOutcome,
  type HandState,
  type JokerTrigger,
  type Participant,
  type Phase,
} from "./state";

const TABLE_PAYOUT = 4;
const PAYOUT_PER_UNUSED_HAND = 1;

export type Action =
  | { readonly type: "deal" }
  | { readonly type: "hit" }
  | { readonly type: "stand" }
  | { readonly type: "doubleDown" }
  | { readonly type: "swap"; readonly cardId: string }
  | { readonly type: "enterShop" }
  | { readonly type: "buyJoker"; readonly jokerId: JokerId }
  /** Replaces the joker offers. */
  | { readonly type: "respin" }
  | { readonly type: "removeCard"; readonly cardId: string }
  /** Starts the next table. */
  | { readonly type: "leaveShop" };

export type ActionType = Action["type"];

export type ActionError =
  | "wrongPhase"
  | "noSwapsLeft"
  | "doubleDownNeedsTwoCards"
  | "cardNotInHand"
  | "jokerNotOffered"
  | "jokerSlotsFull"
  | "respinAlreadyUsed"
  | "noNewJokers"
  | "removalAlreadyUsed"
  | "deckTooSmall"
  | "notEnoughCash"
  | "cardNotOwned";

/** The cash for a cleared table, in its parts. */
export interface Payout {
  readonly table: number;
  readonly unusedHands: number;
}

/** What happened, in order. The client animates these. */
export type GameEvent =
  /** The discard pile was shuffled back in, just before the next card is drawn. */
  | { readonly type: "deckReshuffled"; readonly owner: Participant }
  /** While `faceDown` is true, the client must not show the card or name it in any text. */
  | {
      readonly type: "cardDealt";
      readonly to: Participant;
      readonly card: Card;
      readonly faceDown: boolean;
    }
  | { readonly type: "cardSwapped"; readonly removed: Card; readonly added: Card }
  | { readonly type: "bust"; readonly who: Participant }
  /** One for each dealer card that was face down. */
  | { readonly type: "holeCardRevealed"; readonly card: Card }
  /** Sent once all cards that led to it are on the table, so it gives nothing away. */
  | ({ readonly type: "jokerTriggered" } & JokerTrigger)
  | { readonly type: "handFinished"; readonly outcome: HandOutcome }
  | { readonly type: "tableCleared"; readonly payout: Payout }
  | { readonly type: "runWon" }
  | { readonly type: "runLost" }
  | { readonly type: "shopEntered"; readonly offers: GameState["jokerOffers"] }
  | { readonly type: "jokerBought"; readonly jokerId: JokerId; readonly price: number }
  | {
      readonly type: "shopRespun";
      readonly offers: GameState["jokerOffers"];
      readonly price: number;
    }
  | { readonly type: "cardRemoved"; readonly card: Card; readonly price: number }
  | { readonly type: "tableStarted"; readonly tableNumber: number };

export type ActionResult =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly reason: ActionError };

/** A state on its way through one action, with the events so far. */
interface Step {
  readonly state: GameState;
  readonly hand: HandState;
  readonly events: readonly GameEvent[];
}

const NEEDED_PHASE: Readonly<Record<ActionType, Phase>> = {
  deal: "waitingForDeal",
  hit: "playerTurn",
  stand: "playerTurn",
  doubleDown: "playerTurn",
  swap: "playerTurn",
  enterShop: "tableCleared",
  buyJoker: "shop",
  respin: "shop",
  removeCard: "shop",
  leaveShop: "shop",
};

const ACTION_TYPES = Object.keys(NEEDED_PHASE) as ActionType[];

/**
 * The actions that are possible now. A swap accepts any card in the player's hand, and a removal
 * any card the player owns. For a purchase, `getBuyError` tells which offers are possible.
 */
export function getAllowedActions(state: GameState): ActionType[] {
  return ACTION_TYPES.filter((type) => getActionError(state, type) === null);
}

/** Why an action is not possible now, whatever it is used on. Null if it is possible. */
export function getActionError(state: GameState, type: ActionType): ActionError | null {
  if (state.phase !== NEEDED_PHASE[type]) return "wrongPhase";
  switch (type) {
    case "swap":
      return state.swapsLeft === 0 ? "noSwapsLeft" : null;
    case "doubleDown":
      return state.hand?.playerCards.length === 2 ? null : "doubleDownNeedsTwoCards";
    case "buyJoker":
      return getAnyBuyError(state);
    case "respin":
      return getRespinError(state);
    case "removeCard":
      return getRemovalError(state);
    default:
      return null;
  }
}

/** The single entry point for playing. Never changes its input. */
export function applyAction(state: GameState, action: Action): ActionResult {
  const reason = getActionError(state, action.type);
  if (reason) return { ok: false, reason };

  switch (action.type) {
    case "deal":
      return finishAction(deal(state));
    case "enterShop":
      return enterShop(state);
    case "buyJoker":
      return buyJoker(state, action.jokerId);
    case "respin":
      return respin(state);
    case "removeCard":
      return removeCard(state, action.cardId);
    case "leaveShop":
      return leaveShop(state);
    default:
      return playTurn(state, action);
  }
}

function playTurn(
  state: GameState,
  action: Extract<Action, { type: "hit" | "stand" | "doubleDown" | "swap" }>,
): ActionResult {
  const { hand } = state;
  if (!hand) return { ok: false, reason: "wrongPhase" };
  const step: Step = { state, hand, events: [] };

  switch (action.type) {
    case "hit":
      return finishAction(continueTurn(dealCard(step, "player")));
    case "stand":
      return finishAction(endTurn(step));
    case "doubleDown":
      return finishAction(
        endTurn(dealCard({ ...step, hand: { ...hand, isDoubled: true } }, "player")),
      );
    case "swap": {
      const removed = hand.playerCards.find((card) => card.id === action.cardId);
      if (!removed) return { ok: false, reason: "cardNotInHand" };
      return finishAction(continueTurn(swapCard(step, removed)));
    }
  }
}

function leaveShop(state: GameState): ActionResult {
  const tableNumber = state.tableNumber + 1;
  return {
    ok: true,
    state: createTable(tableNumber, state),
    events: [{ type: "tableStarted", tableNumber }],
  };
}

function finishAction({ state, hand, events }: Step): ActionResult {
  return { ok: true, state: { ...state, hand }, events };
}

function deal(state: GameState): Step {
  let step: Step = {
    state: { ...state, phase: "playerTurn", handsLeft: state.handsLeft - 1 },
    hand: {
      playerCards: [],
      dealerCards: [],
      isDoubled: false,
      hasSwapped: false,
      outcome: null,
    },
    events: [],
  };
  step = dealCard(step, "player");
  step = dealCard(step, "dealer", isFirstDealerCardHidden(state));
  step = dealCard(step, "player");
  step = dealCard(step, "dealer", true);
  return continueTurn(step);
}

/** Ends the player's turn at 21 or more. Otherwise the player decides again. */
function continueTurn(step: Step): Step {
  return evaluateFor(step.state, "player", step.hand.playerCards).isComplete ? endTurn(step) : step;
}

function endTurn(step: Step): Step {
  const { isBust } = evaluateFor(step.state, "player", step.hand.playerCards);
  let current = isBust
    ? addEvent(step, { type: "bust", who: "player" })
    : addTriggers(step, findPreventedBusts(step.state, step.hand));
  current = revealDealerCards(current);
  // After a bust or a natural, more dealer cards could not change the result.
  if (!isBust && !isPlayerNatural(current.state, current.hand)) {
    current = playDealer(current);
  }
  return finishHand(current);
}

function revealDealerCards(step: Step): Step {
  const hidden = step.hand.dealerCards.slice(isFirstDealerCardHidden(step.state) ? 0 : 1);
  return hidden.reduce((s, card) => addEvent(s, { type: "holeCardRevealed", card }), step);
}

function addTriggers(step: Step, triggers: readonly JokerTrigger[]): Step {
  return triggers.reduce((s, trigger) => addEvent(s, { type: "jokerTriggered", ...trigger }), step);
}

function playDealer(step: Step): Step {
  const { state } = step;
  const standsOn = getDealerStandsOn(state);
  let current = step;
  while (evaluateFor(state, "dealer", current.hand.dealerCards).total < standsOn) {
    current = dealCard(current, "dealer");
  }
  return evaluateFor(state, "dealer", current.hand.dealerCards).isBust
    ? addEvent(current, { type: "bust", who: "dealer" })
    : current;
}

function finishHand(step: Step): Step {
  const { state, hand } = step;
  const outcome = resolveHand(state, hand);
  // A prevented bust was already reported when the player's turn ended.
  const newTriggers = outcome.jokerTriggers.filter(({ effect }) => effect.type !== "bustPrevented");
  const score = state.score + outcome.score;
  const finished: Step = {
    state: {
      ...state,
      score,
      winStreak: outcome.result === "win" ? state.winStreak + 1 : 0,
      playerDeck: discardCards(state.playerDeck, hand.playerCards),
      dealerDeck: discardCards(state.dealerDeck, hand.dealerCards),
    },
    hand: { ...hand, outcome },
    events: addEvent(addTriggers(step, newTriggers), { type: "handFinished", outcome }).events,
  };
  if (score >= state.targetScore) return clearTable(finished);
  return state.handsLeft > 0
    ? setPhase(finished, "waitingForDeal")
    : addEvent(setPhase(finished, "runLost"), { type: "runLost" });
}

function clearTable(step: Step): Step {
  const { state } = step;
  const payout: Payout = {
    table: TABLE_PAYOUT,
    unusedHands: state.handsLeft * PAYOUT_PER_UNUSED_HAND,
  };
  const paid = addEvent(
    { ...step, state: { ...state, cash: state.cash + payout.table + payout.unusedHands } },
    { type: "tableCleared", payout },
  );
  return state.tableNumber < TABLE_COUNT
    ? setPhase(paid, "tableCleared")
    : addEvent(setPhase(paid, "runWon"), { type: "runWon" });
}

function setPhase(step: Step, phase: Phase): Step {
  return { ...step, state: { ...step.state, phase } };
}

function dealCard(step: Step, to: Participant, faceDown = false): Step {
  const { card, step: drawn } = takeCard(step, to);
  const { hand } = drawn;
  return addEvent(
    {
      ...drawn,
      hand:
        to === "player"
          ? { ...hand, playerCards: [...hand.playerCards, card] }
          : { ...hand, dealerCards: [...hand.dealerCards, card] },
    },
    { type: "cardDealt", to, card, faceDown },
  );
}

function swapCard(step: Step, removed: Card): Step {
  // Draw before discarding, so that a reshuffle cannot bring back the same card.
  const { card: added, step: drawn } = takeCard(step, "player");
  const { state, hand } = drawn;
  return addEvent(
    {
      ...drawn,
      state: {
        ...state,
        swapsLeft: state.swapsLeft - 1,
        playerDeck: discardCards(state.playerDeck, [removed]),
      },
      hand: {
        ...hand,
        hasSwapped: true,
        playerCards: hand.playerCards.map((card) => (card.id === removed.id ? added : card)),
      },
    },
    { type: "cardSwapped", removed, added },
  );
}

/** Takes the top card of a deck, without putting it anywhere yet. */
function takeCard(step: Step, owner: Participant): { card: Card; step: Step } {
  const { state } = step;
  const deckName = owner === "player" ? "playerDeck" : "dealerDeck";
  const needsReshuffle = state[deckName].drawPile.length === 0;
  const result = drawCard(state[deckName], state.random[deckName]);
  if (!result.ok) {
    // Not an invalid action: a hand reaches 21 long before it holds a whole deck.
    throw new Error(`The ${owner} deck has no cards left`);
  }
  const drawn: Step = {
    ...step,
    state: {
      ...state,
      [deckName]: result.deck,
      random: { ...state.random, [deckName]: result.random },
    },
  };
  return {
    card: result.card,
    step: needsReshuffle ? addEvent(drawn, { type: "deckReshuffled", owner }) : drawn,
  };
}

function addEvent(step: Step, event: GameEvent): Step {
  return { ...step, events: [...step.events, event] };
}
