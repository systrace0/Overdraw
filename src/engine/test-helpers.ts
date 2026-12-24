import { applyAction, type Action, type GameEvent } from "./actions";
import type { Card, Rank } from "./cards";
import { createInitialState, type GameState, type Participant } from "./state";

/** Applies all actions, which must be valid. Returns the state and the events of the last one. */
export function play(start: GameState, ...actions: Action[]) {
  let state = start;
  let events: readonly GameEvent[] = [];
  for (const action of actions) {
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(`${action.type}: ${result.reason}`);
    ({ state, events } = result);
  }
  return { state, events };
}

export function eventTypes(events: readonly GameEvent[]) {
  return events.map((event) => event.type);
}

export function sortedIds(cards: readonly Card[]) {
  return cards.map((card) => card.id).sort();
}

/** Cards with the ids `player-0`, `player-1` and so on, in the given order. */
export function createTestCards(owner: Participant, ranks: readonly Rank[]): Card[] {
  return ranks.map((rank, i) => ({ id: `${owner}-${i}`, rank, suit: "spades" }));
}

/**
 * A state before the first deal whose draw piles hold exactly these cards, first card on top.
 * Drawing more cards than given throws, so a test also notices unexpected draws.
 */
export function createTestState(
  player: readonly Rank[],
  dealer: readonly Rank[],
  overrides: Partial<GameState> = {},
): GameState {
  return {
    ...createInitialState("test"),
    playerDeck: { drawPile: createTestCards("player", player), discardPile: [] },
    dealerDeck: { drawPile: createTestCards("dealer", dealer), discardPile: [] },
    ...overrides,
  };
}

/** A state in the first shop, by default without any joker on offer. */
export function createShopState(overrides: Partial<GameState> = {}): GameState {
  return { ...createInitialState("shop"), phase: "shop", ...overrides };
}
