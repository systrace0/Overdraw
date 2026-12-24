import { describe, expect, it } from "vitest";
import { applyAction, getAllowedActions, type Action } from "../engine/actions";
import { evaluateHand } from "../engine/hand";
import { createInitialState } from "../engine/state";
import { applyEvent, EMPTY_TABLE, prepareView } from "./tableView";

describe("applyEvent", () => {
  it("ends up showing the same table as the engine after every action", () => {
    for (let seed = 0; seed < 100; seed++) {
      let state = createInitialState(`view-${seed}`);
      let view = EMPTY_TABLE;
      for (let turn = 0; getAllowedActions(state).length > 0; turn++) {
        const allowed = getAllowedActions(state);
        const type = allowed[(seed + turn) % allowed.length];
        const cards = type === "removeCard" ? state.ownedCards : state.hand?.playerCards;
        const cardId = cards?.[0]?.id ?? "";
        const needsCard = type === "swap" || type === "removeCard";
        const action = (needsCard ? { type, cardId } : { type }) as Action;

        const cashBefore = state.cash;
        const result = applyAction(state, action);
        if (!result.ok) throw new Error(result.reason);
        state = result.state;
        view = result.events.reduce(applyEvent, prepareView(view, action));

        expect(view.playerCards).toEqual(state.hand?.playerCards ?? []);
        expect(view.dealerCards.map(({ card }) => card)).toEqual(state.hand?.dealerCards ?? []);
        expect(view.dealerCards.some((card) => card.faceDown)).toBe(state.phase === "playerTurn");
        expect(view.outcome).toEqual(state.hand?.outcome ?? null);
        expect(view.isBust).toBe(evaluateHand(state.hand?.playerCards ?? []).isBust);
        expect(view.score).toBe(state.score);
        if (type !== "removeCard" && state.cash > cashBefore) {
          const { table = 0, unusedHands = 0 } = view.payout ?? {};
          expect(table + unusedHands).toBe(state.cash - cashBefore);
        }
        if (state.phase === "waitingForDeal") expect(view.payout).toBeNull();
      }
    }
  });
});
