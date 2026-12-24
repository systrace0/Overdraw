import type { GameEvent } from "../engine/actions";
import type { Card } from "../engine/cards";
import type { HandOutcome } from "../engine/state";

/** What is on the table right now. It follows the engine state event by event. */
export interface TableView {
  readonly playerCards: readonly Card[];
  readonly dealerCards: readonly { readonly card: Card; readonly faceDown: boolean }[];
  readonly outcome: HandOutcome | null;
  readonly score: number;
}

export const EMPTY_TABLE: TableView = {
  playerCards: [],
  dealerCards: [],
  outcome: null,
  score: 0,
};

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
      return { ...view, dealerCards: view.dealerCards.map((c) => ({ ...c, faceDown: false })) };
    case "handFinished":
      return { ...view, outcome: event.outcome, score: view.score + event.outcome.score };
    case "deckReshuffled":
    case "bust":
    case "tableCleared":
    case "runWon":
    case "runLost":
    case "shopEntered":
    case "cardRemoved":
    case "tableStarted":
      return view;
  }
}

/** Whether an event changes what the player sees, and so deserves a pause. */
export function isVisible(event: GameEvent): boolean {
  return ["cardDealt", "cardSwapped", "holeCardRevealed", "handFinished"].includes(event.type);
}
