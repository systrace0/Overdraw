import type { Card, Rank } from "./cards";
import { createInitialState, type GameState, type Participant } from "./state";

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
