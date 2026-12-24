import type { Card } from "./cards";
import { discardCards, drawCard } from "./deck";
import { evaluateHand } from "./hand";
import { isPlayerNatural, resolveHand } from "./scoring";
import type { GameState, HandOutcome, HandState, Participant, Phase } from "./state";

const DEALER_STANDS_ON = 17;

export type Action =
  | { readonly type: "deal" }
  | { readonly type: "hit" }
  | { readonly type: "stand" }
  | { readonly type: "doubleDown" }
  | { readonly type: "swap"; readonly cardId: string };

export type ActionType = Action["type"];

export type ActionError =
  "wrongPhase" | "noSwapsLeft" | "doubleDownNeedsTwoCards" | "cardNotInHand";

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
  | { readonly type: "holeCardRevealed"; readonly card: Card }
  | { readonly type: "handFinished"; readonly outcome: HandOutcome }
  | { readonly type: "tableCleared" }
  | { readonly type: "tableLost" };

export type ActionResult =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly reason: ActionError };

/** A state on its way through one action, with the events so far. */
interface Step {
  readonly state: GameState;
  readonly hand: HandState;
  readonly events: readonly GameEvent[];
}

const ACTION_TYPES: readonly ActionType[] = ["deal", "hit", "stand", "doubleDown", "swap"];

/** The actions that are possible now. A swap accepts any card in the player's hand. */
export function getAllowedActions(state: GameState): ActionType[] {
  return ACTION_TYPES.filter((type) => findError(state, type) === null);
}

/** The single entry point for playing. Never changes its input. */
export function applyAction(state: GameState, action: Action): ActionResult {
  const reason = findError(state, action.type);
  if (reason) return { ok: false, reason };
  if (action.type === "deal") return finishAction(deal(state));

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

function findError(state: GameState, type: ActionType): ActionError | null {
  const neededPhase: Phase = type === "deal" ? "waitingForDeal" : "playerTurn";
  if (state.phase !== neededPhase) return "wrongPhase";
  if (type === "swap" && state.swapsLeft === 0) return "noSwapsLeft";
  if (type === "doubleDown" && state.hand?.playerCards.length !== 2) {
    return "doubleDownNeedsTwoCards";
  }
  return null;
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
  step = dealCard(step, "dealer");
  step = dealCard(step, "player");
  step = dealCard(step, "dealer", true);
  return continueTurn(step);
}

/** Ends the player's turn at 21 or more. Otherwise the player decides again. */
function continueTurn(step: Step): Step {
  return evaluateHand(step.hand.playerCards).total >= 21 ? endTurn(step) : step;
}

function endTurn(step: Step): Step {
  const isBust = evaluateHand(step.hand.playerCards).isBust;
  let current = isBust ? addEvent(step, { type: "bust", who: "player" }) : step;
  current = revealHoleCard(current);
  // After a bust or a natural, more dealer cards could not change the result.
  if (!isBust && !isPlayerNatural(current.hand)) {
    current = playDealer(current);
  }
  return finishHand(current);
}

function revealHoleCard(step: Step): Step {
  const holeCard = step.hand.dealerCards[1];
  return holeCard ? addEvent(step, { type: "holeCardRevealed", card: holeCard }) : step;
}

function playDealer(step: Step): Step {
  let current = step;
  while (evaluateHand(current.hand.dealerCards).total < DEALER_STANDS_ON) {
    current = dealCard(current, "dealer");
  }
  return evaluateHand(current.hand.dealerCards).isBust
    ? addEvent(current, { type: "bust", who: "dealer" })
    : current;
}

function finishHand(step: Step): Step {
  const { state, hand } = step;
  const outcome = resolveHand(hand);
  const score = state.score + outcome.score;
  const phase = phaseAfterHand(score, state);
  const finished: Step = {
    state: {
      ...state,
      phase,
      score,
      playerDeck: discardCards(state.playerDeck, hand.playerCards),
      dealerDeck: discardCards(state.dealerDeck, hand.dealerCards),
    },
    hand: { ...hand, outcome },
    events: [...step.events, { type: "handFinished", outcome }],
  };
  return phase === "waitingForDeal" ? finished : addEvent(finished, { type: phase });
}

function phaseAfterHand(
  score: number,
  { targetScore, handsLeft }: GameState,
): "waitingForDeal" | "tableCleared" | "tableLost" {
  if (score >= targetScore) return "tableCleared";
  return handsLeft > 0 ? "waitingForDeal" : "tableLost";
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
