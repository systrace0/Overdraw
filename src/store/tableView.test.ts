import { describe, expect, it } from "vitest";
import { applyAction, getAllowedActions, type Action } from "../engine/actions";
import { evaluateFor, getVisibleDealerCards } from "../engine/rules";
import { getBuyError } from "../engine/shop";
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
        const jokerId = state.jokerOffers.find((id) => id && getBuyError(state, id) === null);
        const needsCard = type === "swap" || type === "removeCard";
        const action = (
          needsCard ? { type, cardId } : type === "buyJoker" ? { type, jokerId } : { type }
        ) as Action;

        const cashBefore = state.cash;
        const result = applyAction(state, action);
        if (!result.ok) throw new Error(result.reason);
        state = result.state;
        view = result.events.reduce(applyEvent, prepareView(view, action));

        expect(view.playerCards).toEqual(state.hand?.playerCards ?? []);
        expect(view.dealerCards.map(({ card }) => card)).toEqual(state.hand?.dealerCards ?? []);
        const faceUp = view.dealerCards.filter(({ faceDown }) => !faceDown);
        expect(faceUp.map(({ card }) => card)).toEqual(getVisibleDealerCards(state));
        // A lost hand lists no jokers, even if one prevented a bust on the way.
        if (view.outcome?.score) expect(view.jokerTriggers).toEqual(view.outcome.jokerTriggers);
        expect(view.outcome).toEqual(state.hand?.outcome ?? null);
        expect(view.isBust).toBe(
          evaluateFor(state, "player", state.hand?.playerCards ?? []).isBust,
        );
        expect(view.score).toBe(state.score);
        if (state.cash > cashBefore) {
          const { table = 0, unusedHands = 0 } = view.payout ?? {};
          expect(table + unusedHands).toBe(state.cash - cashBefore);
        }
        if (state.phase === "waitingForDeal") expect(view.payout).toBeNull();
      }
    }
  });
});
