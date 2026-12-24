import { describe, expect, it } from "vitest";
import {
  applyAction,
  getAllowedActions,
  type Action,
  type ActionError,
  type GameEvent,
} from "./actions";
import { createDealerCards, type Card, type Rank } from "./cards";
import { createShuffledDeck } from "./deck";
import { evaluateHand } from "./hand";
import { createRandomStreams, randomInt } from "./random";
import { createInitialState, getVisibleDealerCards, type GameState } from "./state";
import { createTestCards, createTestState } from "./test-helpers";

const DEAL: Action = { type: "deal" };
const HIT: Action = { type: "hit" };
const STAND: Action = { type: "stand" };
const DOUBLE: Action = { type: "doubleDown" };

function swap(cardId: string): Action {
  return { type: "swap", cardId };
}

/** Applies all actions, which must be valid. Returns the state and the events of the last one. */
function play(start: GameState, ...actions: Action[]) {
  let state = start;
  let events: readonly GameEvent[] = [];
  for (const action of actions) {
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(`${action.type}: ${result.reason}`);
    ({ state, events } = result);
  }
  return { state, events };
}

function handOf(state: GameState) {
  if (!state.hand) throw new Error("No hand");
  return state.hand;
}

function outcomeOf(state: GameState) {
  return handOf(state).outcome;
}

function ranks(cards: readonly Card[]) {
  return cards.map((card) => card.rank);
}

function eventTypes(events: readonly GameEvent[]) {
  return events.map((event) => event.type);
}

function sortedIds(cards: readonly Card[]) {
  return cards.map((card) => card.id).sort();
}

describe("createInitialState", () => {
  it("starts a table with target 40, 5 hands, 2 swaps and both decks shuffled", () => {
    const state = createInitialState("seed");
    expect(state).toMatchObject({
      phase: "waitingForDeal",
      targetScore: 40,
      score: 0,
      handsLeft: 5,
      swapsLeft: 2,
      hand: null,
    });
    expect(state.playerDeck.drawPile).toHaveLength(26);
    expect(state.dealerDeck.drawPile).toHaveLength(52);
    expect(createInitialState("other").playerDeck).not.toEqual(state.playerDeck);
  });

  it("shuffles the dealer deck with the dealer's own random stream", () => {
    const expected = createShuffledDeck(
      createDealerCards(),
      createRandomStreams("seed").dealerDeck,
    );
    expect(createInitialState("seed").dealerDeck).toEqual(expected.deck);
  });
});

describe("deal", () => {
  it("deals player, dealer face up, player, dealer face down", () => {
    const { state, events } = play(createTestState(["10", "6"], ["9", "8"]), DEAL);
    const [p0, p1] = createTestCards("player", ["10", "6"]);
    const [d0, d1] = createTestCards("dealer", ["9", "8"]);
    expect(events).toEqual([
      { type: "cardDealt", to: "player", card: p0, faceDown: false },
      { type: "cardDealt", to: "dealer", card: d0, faceDown: false },
      { type: "cardDealt", to: "player", card: p1, faceDown: false },
      { type: "cardDealt", to: "dealer", card: d1, faceDown: true },
    ]);
    expect(state).toMatchObject({ phase: "playerTurn", handsLeft: 4, score: 0 });
    expect(state.hand).toEqual({
      playerCards: [p0, p1],
      dealerCards: [d0, d1],
      isDoubled: false,
      hasSwapped: false,
      outcome: null,
    });
  });

  it("hides the hole card until the hand is finished", () => {
    const dealt = play(createTestState(["10", "9"], ["9", "8"]), DEAL).state;
    expect(ranks(getVisibleDealerCards(handOf(dealt)))).toEqual(["9"]);
    const finished = play(dealt, STAND).state;
    expect(ranks(getVisibleDealerCards(handOf(finished)))).toEqual(["9", "8"]);
  });

  it("does not check for a dealer natural before the player's turn", () => {
    const { state } = play(createTestState(["10", "9"], ["A", "K"]), DEAL);
    expect(state.phase).toBe("playerTurn");
    expect(outcomeOf(play(state, STAND).state)).toMatchObject({ result: "loss", score: 0 });
  });

  it("replaces the finished hand and resets its flags", () => {
    const start = createTestState(["5", "6", "7", "2", "2", "3"], ["10", "10", "9", "9"]);
    const { state } = play(start, DEAL, swap("player-0"), DOUBLE, DEAL);
    expect(state.hand).toMatchObject({ isDoubled: false, hasSwapped: false, outcome: null });
    expect(ranks(handOf(state).playerCards)).toEqual(["2", "3"]);
  });
});

describe("natural blackjack", () => {
  it("ends the hand on the deal, scores (21 + 10) x 2, and the dealer draws nothing", () => {
    const { state, events } = play(createTestState(["A", "K"], ["5", "6", "10"]), DEAL);
    expect(eventTypes(events).slice(4)).toEqual([
      "holeCardRevealed",
      "handFinished",
      "tableCleared",
    ]);
    expect(ranks(handOf(state).dealerCards)).toEqual(["5", "6"]);
    expect(outcomeOf(state)).toEqual({
      result: "win",
      isNatural: true,
      chips: 31,
      mult: 2,
      score: 62,
    });
  });

  it("pushes against a dealer natural, without the bonus chips", () => {
    const { state } = play(createTestState(["K", "A"], ["A", "Q"]), DEAL);
    expect(outcomeOf(state)).toEqual({
      result: "push",
      isNatural: true,
      chips: 21,
      mult: 0.5,
      score: 10,
    });
  });

  it("of the dealer beats a drawn 21", () => {
    const { state } = play(createTestState(["5", "6", "10"], ["A", "K"]), DEAL, HIT);
    expect(outcomeOf(state)).toMatchObject({ result: "loss", chips: 0, mult: 0, score: 0 });
  });
});

describe("hit", () => {
  it("draws one card and lets the player go on below 21", () => {
    const { state, events } = play(createTestState(["10", "6", "4"], ["9", "8"]), DEAL, HIT);
    expect(eventTypes(events)).toEqual(["cardDealt"]);
    expect(ranks(handOf(state).playerCards)).toEqual(["10", "6", "4"]);
    expect(state.phase).toBe("playerTurn");
  });

  it("stands automatically at 21, which scores 10 bonus chips on a win", () => {
    const { state } = play(createTestState(["10", "6", "5"], ["9", "8"]), DEAL, HIT);
    expect(outcomeOf(state)).toEqual({
      result: "win",
      isNatural: false,
      chips: 31,
      mult: 1,
      score: 31,
    });
  });

  it("busts at 22: the hole card is revealed but the dealer draws nothing", () => {
    const { state, events } = play(createTestState(["10", "6", "6"], ["5", "6"]), DEAL, HIT);
    expect(eventTypes(events)).toEqual(["cardDealt", "bust", "holeCardRevealed", "handFinished"]);
    expect(events[1]).toEqual({ type: "bust", who: "player" });
    expect(outcomeOf(state)).toEqual({
      result: "loss",
      isNatural: false,
      chips: 0,
      mult: 0,
      score: 0,
    });
    expect(state.phase).toBe("waitingForDeal");
  });
});

describe("stand and the dealer's turn", () => {
  it("reveals the hole card before the dealer draws", () => {
    const { events } = play(createTestState(["10", "9"], ["10", "6", "2"]), DEAL, STAND);
    const [, hole, third] = createTestCards("dealer", ["10", "6", "2"]);
    expect(events.slice(0, 2)).toEqual([
      { type: "holeCardRevealed", card: hole },
      { type: "cardDealt", to: "dealer", card: third, faceDown: false },
    ]);
  });

  it.each<{ name: string; dealer: Rank[]; drawn: number }>([
    { name: "draws at 16", dealer: ["10", "6", "2"], drawn: 1 },
    { name: "draws at a soft 16", dealer: ["A", "5", "2"], drawn: 1 },
    { name: "keeps drawing until 17", dealer: ["2", "3", "4", "5", "3"], drawn: 3 },
    { name: "stands on a hard 17", dealer: ["10", "7", "2"], drawn: 0 },
    { name: "stands on a soft 17", dealer: ["A", "6", "2"], drawn: 0 },
  ])("$name", ({ dealer, drawn }) => {
    const { state } = play(createTestState(["10", "9"], dealer), DEAL, STAND);
    expect(handOf(state).dealerCards).toHaveLength(2 + drawn);
  });

  it.each<{ name: string; dealer: Rank[]; result: string; chips: number; score: number }>([
    { name: "a higher total wins", dealer: ["10", "8"], result: "win", chips: 19, score: 19 },
    {
      name: "a push scores half, rounded down",
      dealer: ["10", "9"],
      result: "push",
      chips: 19,
      score: 9,
    },
    { name: "a lower total loses", dealer: ["10", "10"], result: "loss", chips: 0, score: 0 },
    { name: "a dealer bust wins", dealer: ["10", "6", "6"], result: "win", chips: 19, score: 19 },
    {
      name: "a dealer 21 is no bust",
      dealer: ["10", "6", "5"],
      result: "loss",
      chips: 0,
      score: 0,
    },
  ])("$name", ({ dealer, result, chips, score }) => {
    const { state } = play(createTestState(["10", "9"], dealer), DEAL, STAND);
    expect(outcomeOf(state)).toMatchObject({ result, chips, score });
    expect(state.score).toBe(score);
  });

  it("reports a dealer bust", () => {
    const { events } = play(createTestState(["10", "2"], ["10", "6", "6"]), DEAL, STAND);
    expect(events).toContainEqual({ type: "bust", who: "dealer" });
  });

  it("pushes 21 against 21 without the bonus chips", () => {
    const { state } = play(createTestState(["10", "6", "5"], ["10", "6", "5"]), DEAL, HIT);
    expect(outcomeOf(state)).toMatchObject({ result: "push", chips: 21, mult: 0.5, score: 10 });
  });
});

describe("double down", () => {
  it.each<{ name: string; player: Rank[]; dealer: Rank[]; expected: object }>([
    {
      name: "doubles the mult on a win",
      player: ["5", "6", "9"],
      dealer: ["10", "8"],
      expected: { result: "win", chips: 20, mult: 2, score: 40 },
    },
    {
      name: "doubles a win with exactly 21, bonus chips included",
      player: ["5", "6", "10"],
      dealer: ["10", "8"],
      expected: { result: "win", chips: 31, mult: 2, score: 62 },
    },
    {
      name: "changes nothing on a push",
      player: ["5", "6", "7"],
      dealer: ["10", "8"],
      expected: { result: "push", chips: 18, mult: 0.5, score: 9 },
    },
    {
      name: "changes nothing on a loss",
      player: ["5", "6", "2"],
      dealer: ["10", "8"],
      expected: { result: "loss", chips: 0, mult: 0, score: 0 },
    },
    {
      name: "can bust",
      player: ["10", "6", "10"],
      dealer: ["10", "6"],
      expected: { result: "loss", chips: 0, mult: 0, score: 0 },
    },
  ])("$name", ({ player, dealer, expected }) => {
    const { state } = play(createTestState(player, dealer), DEAL, DOUBLE);
    expect(handOf(state).playerCards).toHaveLength(3);
    expect(handOf(state).isDoubled).toBe(true);
    expect(outcomeOf(state)).toMatchObject(expected);
  });
});

describe("swap", () => {
  it("puts the new card in the old card's position and discards the old one", () => {
    const start = createTestState(["10", "6", "4"], ["9", "8"]);
    const { state, events } = play(start, DEAL, swap("player-0"));
    const [removed, kept, added] = createTestCards("player", ["10", "6", "4"]);
    expect(events).toEqual([{ type: "cardSwapped", removed, added }]);
    expect(handOf(state).playerCards).toEqual([added, kept]);
    expect(state.playerDeck.discardPile).toEqual([removed]);
    expect(state).toMatchObject({ phase: "playerTurn", swapsLeft: 1 });
  });

  it("never returns the same card when the draw pile is empty", () => {
    const start = createTestState([], ["9", "8"], {
      playerDeck: {
        drawPile: createTestCards("player", ["10", "6"]),
        discardPile: [{ id: "old", rank: "4", suit: "hearts" }],
      },
    });
    const { state, events } = play(start, DEAL, swap("player-0"));
    expect(eventTypes(events)).toEqual(["deckReshuffled", "cardSwapped"]);
    expect(handOf(state).playerCards.map((card) => card.id)).toEqual(["old", "player-1"]);
    expect(state.playerDeck.discardPile.map((card) => card.id)).toEqual(["player-0"]);
  });

  it("can bust", () => {
    const start = createTestState(["10", "2", "8", "5"], ["9", "8"]);
    const { state } = play(start, DEAL, HIT, swap("player-1"));
    expect(ranks(handOf(state).playerCards)).toEqual(["10", "5", "8"]);
    expect(outcomeOf(state)).toMatchObject({ result: "loss", score: 0 });
  });

  it("to an ace and a 10 ends the turn at 21, but is not a natural", () => {
    const start = createTestState(["A", "5", "K"], ["9", "5", "4"]);
    const { state } = play(start, DEAL, swap("player-1"));
    expect(ranks(handOf(state).dealerCards)).toEqual(["9", "5", "4"]);
    expect(outcomeOf(state)).toEqual({
      result: "win",
      isNatural: false,
      chips: 31,
      mult: 1,
      score: 31,
    });
  });

  it("to an ace and a 10 loses against a dealer natural", () => {
    const { state } = play(createTestState(["A", "5", "K"], ["A", "K"]), DEAL, swap("player-1"));
    expect(outcomeOf(state)).toMatchObject({ result: "loss", score: 0 });
  });

  it("still allows doubling down with two cards", () => {
    const start = createTestState(["10", "6", "5", "9"], ["10", "8"]);
    const { state } = play(start, DEAL, swap("player-0"), DOUBLE);
    expect(outcomeOf(state)).toMatchObject({ result: "win", chips: 20, mult: 2, score: 40 });
  });
});

describe("table", () => {
  it("adds up hand scores and keeps the finished hand until the next deal", () => {
    const start = createTestState(["10", "9", "10", "8"], ["10", "8", "10", "7"]);
    const first = play(start, DEAL, STAND).state;
    expect(first).toMatchObject({ phase: "waitingForDeal", score: 19, handsLeft: 4 });
    expect(ranks(handOf(first).playerCards)).toEqual(["10", "9"]);
    expect(play(first, DEAL, STAND).state).toMatchObject({ score: 37, handsLeft: 3 });
  });

  it("moves all cards of a finished hand to their owners' discard piles", () => {
    const start = createTestState(["10", "2", "7"], ["10", "6", "2"]);
    const { state } = play(start, DEAL, HIT, STAND);
    expect(sortedIds(state.playerDeck.discardPile)).toEqual(["player-0", "player-1", "player-2"]);
    expect(sortedIds(state.dealerDeck.discardPile)).toEqual(["dealer-0", "dealer-1", "dealer-2"]);
  });

  it("reshuffles the discard pile during a deal and reports it before the card", () => {
    const start = createTestState(["10", "9", "8"], ["10", "8", "10", "7"]);
    const { state, events } = play(start, DEAL, STAND, DEAL);
    expect(eventTypes(events)).toEqual([
      "cardDealt",
      "cardDealt",
      "deckReshuffled",
      "cardDealt",
      "cardDealt",
    ]);
    expect(events[2]).toEqual({ type: "deckReshuffled", owner: "player" });
    expect(state.playerDeck.discardPile).toEqual([]);
  });

  it("reshuffles the dealer deck with the dealer's own random stream", () => {
    const discardPile = createTestCards("dealer", ["2", "3", "4", "5", "6", "7", "8"]);
    const start = createTestState(["2", "3"], [], { dealerDeck: { drawPile: [], discardPile } });
    const expected = createShuffledDeck(discardPile, start.random.dealerDeck);
    const { state, events } = play(start, DEAL);
    expect(events[1]).toEqual({ type: "deckReshuffled", owner: "dealer" });
    expect(handOf(state).dealerCards).toEqual(expected.deck.drawPile.slice(0, 2));
    expect(state.random).toEqual({ ...start.random, dealerDeck: expected.random });
  });

  it("goes on while one hand is left", () => {
    const start = createTestState(["10", "9"], ["10", "8"], { handsLeft: 2 });
    expect(play(start, DEAL, STAND).state).toMatchObject({ phase: "waitingForDeal", handsLeft: 1 });
  });

  it.each([
    { score: 21, phase: "tableCleared" },
    { score: 20, phase: "waitingForDeal" },
  ])("with $score points before a 19 point win is then in phase $phase", ({ score, phase }) => {
    const start = createTestState(["10", "9"], ["10", "8"], { score });
    const { state, events } = play(start, DEAL, STAND);
    expect(state.phase).toBe(phase);
    expect(state.handsLeft).toBe(4);
    expect(eventTypes(events).includes("tableCleared")).toBe(phase === "tableCleared");
  });

  it("is lost after the last hand below the target", () => {
    const start = createTestState(["10", "9"], ["10", "8"], { score: 20, handsLeft: 1 });
    const { state, events } = play(start, DEAL, STAND);
    expect(state).toMatchObject({ phase: "tableLost", score: 39, handsLeft: 0 });
    expect(eventTypes(events).slice(-2)).toEqual(["handFinished", "tableLost"]);
  });

  it("is cleared when the last hand reaches the target", () => {
    const start = createTestState(["10", "9"], ["10", "8"], { score: 21, handsLeft: 1 });
    expect(play(start, DEAL, STAND).state).toMatchObject({ phase: "tableCleared", score: 40 });
  });
});

describe("invalid actions", () => {
  const waiting = createTestState(["2", "3", "4", "5"], ["9", "8"]);
  const twoCards = play(waiting, DEAL).state;
  const threeCards = play(twoCards, HIT).state;
  const cleared: GameState = { ...waiting, phase: "tableCleared" };
  const lost: GameState = { ...waiting, phase: "tableLost" };

  it.each<{ name: string; state: GameState; action: Action; reason: ActionError }>([
    ...[HIT, STAND, DOUBLE, swap("player-0")].map((action) => ({
      name: `${action.type} before the deal`,
      state: waiting,
      action,
      reason: "wrongPhase" as const,
    })),
    { name: "deal during a hand", state: twoCards, action: DEAL, reason: "wrongPhase" },
    { name: "deal after clearing the table", state: cleared, action: DEAL, reason: "wrongPhase" },
    { name: "deal after losing the table", state: lost, action: DEAL, reason: "wrongPhase" },
    {
      name: "double down with three cards",
      state: threeCards,
      action: DOUBLE,
      reason: "doubleDownNeedsTwoCards",
    },
    {
      name: "swap without swaps left",
      state: { ...twoCards, swapsLeft: 0 },
      action: swap("player-0"),
      reason: "noSwapsLeft",
    },
    {
      name: "swap of a dealer card",
      state: twoCards,
      action: swap("dealer-0"),
      reason: "cardNotInHand",
    },
    {
      name: "swap of a card still in the deck",
      state: twoCards,
      action: swap("player-3"),
      reason: "cardNotInHand",
    },
  ])("rejects $name", ({ state, action, reason }) => {
    const before = structuredClone(state);
    expect(applyAction(state, action)).toEqual({ ok: false, reason });
    expect(state).toEqual(before);
  });
});

describe("getAllowedActions", () => {
  const start = createTestState(["2", "3", "4"], ["9", "8"]);

  it("follows the phase, the number of cards and the swaps left", () => {
    expect(getAllowedActions(start)).toEqual(["deal"]);
    const dealt = play(start, DEAL).state;
    expect(getAllowedActions(dealt)).toEqual(["hit", "stand", "doubleDown", "swap"]);
    expect(getAllowedActions({ ...dealt, swapsLeft: 0 })).toEqual(["hit", "stand", "doubleDown"]);
    expect(getAllowedActions(play(dealt, HIT).state)).toEqual(["hit", "stand", "swap"]);
  });

  it.each(["tableCleared", "tableLost"] as const)("allows nothing in phase %s", (phase) => {
    expect(getAllowedActions({ ...start, phase })).toEqual([]);
  });
});

/** Plays a whole table with random allowed actions and calls `check` after every action. */
function playRandomTable(seed: string, check: (state: GameState) => void = () => undefined) {
  let state = createInitialState(seed);
  let random = createRandomStreams(`bot:${seed}`).shop;
  const pick = <T>(items: readonly T[]): T => {
    const roll = randomInt(random, items.length);
    random = roll.random;
    return items[roll.value] as T;
  };
  const actions: Action[] = [];
  for (let allowed = getAllowedActions(state); allowed.length > 0;) {
    // Far above the longest possible table, so a game that never ends fails here.
    if (actions.length > 200) throw new Error(`Table with seed ${seed} does not end`);
    const type = pick(allowed);
    const action = type === "swap" ? swap(pick(handOf(state).playerCards).id) : { type };
    state = play(state, action).state;
    actions.push(action);
    check(state);
    allowed = getAllowedActions(state);
  }
  return { state, actions };
}

describe("state", () => {
  it("is never mutated", () => {
    // Writing to a frozen object throws in an ES module.
    playRandomTable("frozen", deepFreeze);
    const start = createTestState(["10", "6", "4", "3"], ["9", "8"]);
    const before = structuredClone(start);
    play(start, DEAL, swap("player-0"), HIT, STAND);
    expect(start).toEqual(before);
  });

  it("can be saved as JSON in the middle of a hand", () => {
    const start = createTestState(["2", "3", "4", "5"], ["9", "8"]);
    const midHand = play(start, DEAL, swap("player-0")).state;
    const restored = JSON.parse(JSON.stringify(midHand)) as GameState;
    expect(restored).toEqual(midHand);
    expect(play(restored, HIT)).toEqual(play(midHand, HIT));
  });

  it("is the same for the same seed and actions", () => {
    const { state, actions } = playRandomTable("seed");
    expect(play(createInitialState("seed"), ...actions).state).toEqual(state);
  });
});

function deepFreeze(value: unknown): void {
  if (typeof value !== "object" || value === null || Object.isFrozen(value)) return;
  Object.freeze(value);
  Object.values(value).forEach(deepFreeze);
}

describe("random play", () => {
  it("never loses or duplicates a card, always ends and keeps swaps at zero or more", () => {
    const initial = createInitialState("any");
    const playerIds = sortedIds(initial.playerDeck.drawPile);
    const dealerIds = sortedIds(initial.dealerDeck.drawPile);

    const phases = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const { state: end } = playRandomTable(`table-${i}`, (state) => {
        // The cards of a finished hand are already in the discard piles.
        const inPlay = state.phase === "playerTurn" ? handOf(state) : null;
        const { playerDeck, dealerDeck } = state;
        expect(
          sortedIds([
            ...playerDeck.drawPile,
            ...playerDeck.discardPile,
            ...(inPlay?.playerCards ?? []),
          ]),
        ).toEqual(playerIds);
        expect(
          sortedIds([
            ...dealerDeck.drawPile,
            ...dealerDeck.discardPile,
            ...(inPlay?.dealerCards ?? []),
          ]),
        ).toEqual(dealerIds);
        expect(state.swapsLeft).toBeGreaterThanOrEqual(0);
        expect(state.handsLeft).toBeGreaterThanOrEqual(0);
        if (inPlay) expect(evaluateHand(inPlay.playerCards).total).toBeLessThan(21);
      });
      expect(end.phase).toBe(end.score >= 40 ? "tableCleared" : "tableLost");
      if (end.phase === "tableLost") expect(end.handsLeft).toBe(0);
      phases.add(end.phase);
    }
    // Both endings were really played.
    expect(phases.size).toBe(2);
  });
});
