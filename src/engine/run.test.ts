import { describe, expect, it } from "vitest";
import { applyAction, getAllowedActions, type Action } from "./actions";
import { createDealerCards, createPlayerStartingCards, type Card } from "./cards";
import { createShuffledDeck } from "./deck";
import { createRandomStreams, randomInt } from "./random";
import { evaluateFor } from "./rules";
import { getBuyError } from "./shop";
import { createInitialState, type GameState } from "./state";
import { createShopState, createTestState, eventTypes, play } from "./test-helpers";

const DEAL: Action = { type: "deal" };
const STAND: Action = { type: "stand" };
const ENTER_SHOP: Action = { type: "enterShop" };
const LEAVE_SHOP: Action = { type: "leaveShop" };

function remove(cardId: string): Action {
  return { type: "removeCard", cardId };
}

/** Wins one hand with 19 points against 18. */
function winWith19(overrides: Partial<GameState>) {
  return play(createTestState(["10", "9"], ["10", "8"], overrides), DEAL, STAND);
}

describe("clearing a table", () => {
  it.each([
    { handsLeft: 5, unusedHands: 4, cash: 12 },
    { handsLeft: 3, unusedHands: 2, cash: 10 },
    { handsLeft: 1, unusedHands: 0, cash: 8 },
  ])(
    "pays 4 Euronen plus $unusedHands with $handsLeft hands before the last deal",
    ({ handsLeft, unusedHands, cash }) => {
      const { state, events } = winWith19({ score: 21, handsLeft });
      expect(events.at(-1)).toEqual({ type: "tableCleared", payout: { table: 4, unusedHands } });
      expect(state).toMatchObject({ phase: "tableCleared", cash });
    },
  );

  it("keeps the last hand visible until the shop, and only allows entering it", () => {
    const { state } = winWith19({ score: 21 });
    expect(state.hand?.outcome).toMatchObject({ result: "win", score: 19 });
    expect(getAllowedActions(state)).toEqual(["enterShop"]);
  });

  it("goes on to the shop after table 2", () => {
    const { state } = winWith19({ tableNumber: 2, targetScore: 75, score: 56 });
    expect(state.phase).toBe("tableCleared");
  });

  it("wins the run at table 3, which also pays, and there is no shop after it", () => {
    const { state, events } = winWith19({
      tableNumber: 3,
      targetScore: 130,
      score: 111,
      handsLeft: 2,
    });
    expect(state).toMatchObject({ phase: "runWon", score: 130, cash: 9 });
    expect(eventTypes(events).slice(-3)).toEqual(["handFinished", "tableCleared", "runWon"]);
    expect(applyAction(state, ENTER_SHOP)).toEqual({ ok: false, reason: "wrongPhase" });
  });

  it("does not win the run one point below the last target", () => {
    const { state } = winWith19({
      tableNumber: 3,
      targetScore: 130,
      score: 110,
      handsLeft: 1,
    });
    expect(state).toMatchObject({ phase: "runLost", score: 129, cash: 4 });
  });
});

describe("the next table", () => {
  it.each([
    { from: 1, to: 2, target: 75 },
    { from: 2, to: 3, target: 130 },
  ])("after table $from is table $to with target $target", ({ from, to, target }) => {
    const start = createShopState({
      tableNumber: from,
      score: 99,
      handsLeft: 1,
      swapsLeft: 0,
      cash: 9,
    });
    const { state, events } = play(start, remove("player-spades-2"), LEAVE_SHOP);
    expect(events).toEqual([{ type: "tableStarted", tableNumber: to }]);
    expect(state).toMatchObject({
      phase: "waitingForDeal",
      tableNumber: to,
      targetScore: target,
      score: 0,
      handsLeft: 5,
      swapsLeft: 2,
      cash: 6,
      hand: null,
      hasRemovedCard: false,
    });
  });

  it("shuffles all owned cards and all dealer cards, continuing both random streams", () => {
    const cleared = play(createInitialState("next"), DEAL).state;
    const shop: GameState = { ...cleared, phase: "shop" };
    const removed = play(shop, remove("player-hearts-9")).state;
    const player = createShuffledDeck(removed.ownedCards, shop.random.playerDeck);
    const dealer = createShuffledDeck(createDealerCards(), shop.random.dealerDeck);

    const { state } = play(removed, LEAVE_SHOP);
    expect(state.playerDeck).toEqual(player.deck);
    expect(state.dealerDeck).toEqual(dealer.deck);
    expect(state.random).toEqual({
      ...shop.random,
      playerDeck: player.random,
      dealerDeck: dealer.random,
    });
    expect(state.playerDeck.drawPile).toHaveLength(25);
    expect(state.dealerDeck.drawPile).toHaveLength(52);
  });
});

/**
 * Plays a whole run with random allowed actions and calls `check` after every action. A careful
 * player stands on 17 or more, so that some runs get far.
 */
function playRandomRun(
  seed: string,
  { isCareful = true, check = () => undefined }: RandomRunOptions = {},
) {
  let state = createInitialState(seed);
  let random = createRandomStreams(`bot:${seed}`).shop;
  const pick = <T>(items: readonly T[]): T => {
    const roll = randomInt(random, items.length);
    random = roll.random;
    return items[roll.value] as T;
  };
  const chooseAction = (): Action => {
    const cards = state.hand?.playerCards ?? [];
    if (
      isCareful &&
      state.phase === "playerTurn" &&
      evaluateFor(state, "player", cards).total >= 17
    ) {
      return STAND;
    }
    const type = pick(getAllowedActions(state));
    if (type === "swap") return { type, cardId: pick(cards).id };
    if (type === "removeCard") return { type, cardId: pick(state.ownedCards).id };
    if (type === "buyJoker") {
      const offers = state.jokerOffers.filter((id) => id !== null);
      return { type, jokerId: pick(offers.filter((id) => getBuyError(state, id) === null)) };
    }
    return { type };
  };
  const actions: Action[] = [];
  while (getAllowedActions(state).length > 0) {
    // Far above the longest possible run, so a game that never ends fails here.
    if (actions.length > 600) throw new Error(`Run with seed ${seed} does not end`);
    const action = chooseAction();
    state = play(state, action).state;
    actions.push(action);
    check(state, action);
  }
  return { state, actions };
}

interface RandomRunOptions {
  isCareful?: boolean;
  check?: (state: GameState, action: Action) => void;
}

function deepFreeze(value: unknown): void {
  if (typeof value !== "object" || value === null || Object.isFrozen(value)) return;
  Object.freeze(value);
  Object.values(value).forEach(deepFreeze);
}

describe("state", () => {
  it("is never mutated", () => {
    // Writing to a frozen object throws in an ES module.
    for (let i = 0; i < 20; i++) playRandomRun(`frozen-${i}`, { check: deepFreeze });
    const shop = createShopState();
    deepFreeze(shop);
    expect(() => play(shop, remove("player-spades-2"), LEAVE_SHOP, DEAL)).not.toThrow();
  });

  it("can be saved as JSON in the middle of a hand", () => {
    const start = createTestState(["2", "3", "4", "5"], ["9", "8"]);
    const midHand = play(start, DEAL, { type: "swap", cardId: "player-0" }).state;
    const restored = JSON.parse(JSON.stringify(midHand)) as GameState;
    expect(restored).toEqual(midHand);
    expect(play(restored, { type: "hit" })).toEqual(play(midHand, { type: "hit" }));
  });

  it("can be saved as JSON in the shop", () => {
    const shop = play(createShopState(), remove("player-spades-K")).state;
    const restored = JSON.parse(JSON.stringify(shop)) as GameState;
    expect(restored).toEqual(shop);
    expect(play(restored, LEAVE_SHOP, DEAL)).toEqual(play(shop, LEAVE_SHOP, DEAL));
  });

  it("is the same for the same seed and actions", () => {
    const runs = Array.from({ length: 50 }, (_, i) => ({
      seed: `same-${i}`,
      ...playRandomRun(`same-${i}`),
    }));
    for (const { seed, state, actions } of runs) {
      expect(play(createInitialState(seed), ...actions).state).toEqual(state);
    }
    // The comparison covered at least one shop.
    expect(runs.some(({ state }) => state.tableNumber > 1)).toBe(true);
  });
});

/** Whether these are exactly the cards with these ids, each of them once. */
function hasExactly(cards: readonly Card[], ids: ReadonlySet<string>) {
  const found = new Set(cards.map((card) => card.id));
  return (
    cards.length === ids.size && found.size === ids.size && [...found].every((id) => ids.has(id))
  );
}

describe("random play", () => {
  it("keeps decks, jokers, rules and counters valid through whole runs", () => {
    const dealerIds = new Set(createDealerCards().map((card) => card.id));
    const endings = new Set<string>();
    const actionsSeen = new Set<string>();

    for (let i = 0; i < 1500; i++) {
      const owned = new Set(createPlayerStartingCards().map((card) => card.id));
      const { tableRules } = createInitialState(`run-${i}`);
      let jokers: readonly string[] = [];
      const { state: end } = playRandomRun(`run-${i}`, {
        isCareful: i % 5 > 0,
        check: (state, action) => {
          if (action.type === "removeCard") owned.delete(action.cardId);
          if (action.type === "buyJoker") jokers = [...jokers, action.jokerId];
          actionsSeen.add(action.type);
          const offers = state.jokerOffers.filter((id) => id !== null);
          const checks: Record<string, boolean> = {
            jokers: state.jokers.join() === jokers.join(),
            "different jokers":
              new Set([...jokers, ...offers]).size === jokers.length + offers.length,
            "offer count": state.jokerOffers.length === (state.phase === "shop" ? 2 : 0),
            "table rules": state.tableRules.join() === tableRules.join(),
            "owned cards": hasExactly(state.ownedCards, owned),
            cash: state.cash >= 0,
            "swaps left": state.swapsLeft >= 0,
            "hands left": state.handsLeft >= 0,
          };
          // In the shop, the piles still belong to the table before.
          if (state.phase !== "shop") {
            // The cards of a finished hand are already in the discard piles.
            const inPlay = state.phase === "playerTurn" ? state.hand : null;
            const { playerDeck, dealerDeck } = state;
            checks["player deck"] = hasExactly(
              [...playerDeck.drawPile, ...playerDeck.discardPile, ...(inPlay?.playerCards ?? [])],
              owned,
            );
            checks["dealer deck"] = hasExactly(
              [...dealerDeck.drawPile, ...dealerDeck.discardPile, ...(inPlay?.dealerCards ?? [])],
              dealerIds,
            );
            checks["turn ends at 21"] =
              !inPlay || evaluateFor(state, "player", inPlay.playerCards).total < 21;
          }
          // One `expect` per check would be too slow for this many actions.
          const failed = Object.keys(checks).filter((name) => !checks[name]);
          if (failed.length > 0) {
            throw new Error(`run-${i}, after ${action.type}: wrong ${failed.join(", ")}`);
          }
        },
      });
      expect(end.targetScore).toBe([40, 75, 130][end.tableNumber - 1]);
      if (end.phase === "runWon") {
        expect(end.tableNumber).toBe(3);
        expect(end.score).toBeGreaterThanOrEqual(130);
      } else {
        expect(end).toMatchObject({ phase: "runLost", handsLeft: 0 });
        expect(end.score).toBeLessThan(end.targetScore);
      }
      endings.add(`${end.phase} at table ${end.tableNumber}`);
    }
    expect([...actionsSeen]).toEqual(expect.arrayContaining(["buyJoker", "respin", "removeCard"]));
    // Every possible ending was really played.
    expect([...endings].sort()).toEqual([
      "runLost at table 1",
      "runLost at table 2",
      "runLost at table 3",
      "runWon at table 3",
    ]);
  });
});
