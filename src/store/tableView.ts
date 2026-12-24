import type { Action, GameEvent, Payout } from "../engine/actions";
import type { Card } from "../engine/cards";
import type { HandOutcome, JokerTrigger } from "../engine/state";

/** What is on the table right now. It follows the engine state event by event. */
export interface TableView {
  readonly playerCards: readonly Card[];
  readonly dealerCards: readonly { readonly card: Card; readonly faceDown: boolean }[];
  /** Whether the player went over the limit in this hand. */
  readonly isBust: boolean;
  /** The jokers that did something in this hand. */
  readonly jokerTriggers: readonly JokerTrigger[];
  readonly outcome: HandOutcome | null;
  readonly score: number;
  /** What the table paid. Null until it is cleared. */
  readonly payout: Payout | null;
}

export const EMPTY_TABLE: TableView = {
  playerCards: [],
  dealerCards: [],
  isBust: false,
  jokerTriggers: [],
  outcome: null,
  score: 0,
  payout: null,
};

/** The view an action starts from, before its first event. A deal clears the last hand. */
export function prepareView(view: TableView, action: Action): TableView {
  return action.type === "deal" ? { ...EMPTY_TABLE, score: view.score } : view;
}

export function applyEvent(view: TableView, event: GameEvent): TableView {
  switch (event.type) {
    case "cardDealt":
      return event.to === "player"
        ? { ...view, playerCards: [...view.playerCards, event.card] }
        : {
            ...view,
            dealerCards: [...view.dealerCards, { card: event.card, faceDown: event.faceDown }],
          };
    case "cardSwapped":
      return {
        ...view,
        playerCards: view.playerCards.map((card) =>
          card.id === event.removed.id ? event.added : card,
        ),
      };
    case "holeCardRevealed":
      return {
        ...view,
        dealerCards: view.dealerCards.map((dealt) =>
          dealt.card.id === event.card.id ? { ...dealt, faceDown: false } : dealt,
        ),
      };
    case "jokerTriggered": {
      const { jokerId, effect } = event;
      return { ...view, jokerTriggers: [...view.jokerTriggers, { jokerId, effect }] };
    }
    case "handFinished":
      return { ...view, outcome: event.outcome, score: view.score + event.outcome.score };
    case "bust":
      return event.who === "player" ? { ...view, isBust: true } : view;
    case "tableCleared":
      return { ...view, payout: event.payout };
    case "tableStarted":
      return EMPTY_TABLE;
    case "deckReshuffled":
    case "runWon":
    case "runLost":
    case "shopEntered":
    case "jokerBought":
    case "shopRespun":
    case "cardRemoved":
      return view;
  }
}

/** Whether an event changes what the player sees, and so deserves a pause. */
export function isVisible(event: GameEvent): boolean {
  return [
    "cardDealt",
    "cardSwapped",
    "holeCardRevealed",
    "jokerTriggered",
    "handFinished",
  ].includes(event.type);
}
