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
      for (let turn = 0; state.phase === "waitingForDeal" || state.phase === "playerTurn"; turn++) {
        const allowed = getAllowedActions(state);
        const type = allowed[(seed + turn) % allowed.length];
        const cardId = state.hand?.playerCards[0]?.id ?? "";
        const action = (type === "swap" ? { type, cardId } : { type }) as Action;

        const result = applyAction(state, action);
        if (!result.ok) throw new Error(result.reason);
        state = result.state;
        view = result.events.reduce(applyEvent, prepareView(view, action));

        expect(view.playerCards).toEqual(state.hand?.playerCards);
        expect(view.dealerCards.map(({ card }) => card)).toEqual(state.hand?.dealerCards);
        expect(view.dealerCards[1]?.faceDown).toBe(state.hand?.outcome === null);
        expect(view.outcome).toEqual(state.hand?.outcome);
        expect(view.isBust).toBe(evaluateHand(state.hand?.playerCards ?? []).isBust);
        expect(view.score).toBe(state.score);
      }
    }
  });
});
