import { describe, expect, it } from "vitest";
import type { Action } from "../actions";
import type { Rank } from "../cards";
import type { GameState, JokerTrigger } from "../state";
import { createTestState, eventTypes, play } from "../test-helpers";
import type { JokerId } from "./jokers";

const DEAL: Action = { type: "deal" };
const HIT: Action = { type: "hit" };
const STAND: Action = { type: "stand" };
const DOUBLE: Action = { type: "doubleDown" };

/** Plays one hand with the given jokers. The target is far away, so the table goes on. */
function playHand(
  jokers: readonly JokerId[],
  player: readonly Rank[],
  dealer: readonly Rank[],
  actions: readonly Action[],
  overrides: Partial<GameState> = {},
) {
  const start = createTestState(player, dealer, { jokers, targetScore: 999, ...overrides });
  const { state, events } = play(start, DEAL, ...actions);
  if (!state.hand?.outcome) throw new Error("The hand is not finished");
  const triggers = events.filter((event) => event.type === "jokerTriggered");
  return { state, events, triggers, outcome: state.hand.outcome };
}

function multAdded(jokerId: JokerId, amount: number): JokerTrigger {
  return { jokerId, effect: { type: "multAdded", amount } };
}

const TRIPLED: JokerTrigger = {
  jokerId: "highRoller",
  effect: { type: "doubleDownMult", mult: 3 },
};
const SAVED: JokerTrigger = { jokerId: "safetyNet", effect: { type: "bustPrevented" } };

/** The outcome and the events must name the same triggers. */
function expectTriggers(hand: ReturnType<typeof playHand>, expected: readonly JokerTrigger[]) {
  expect(hand.outcome.jokerTriggers).toEqual(expected);
  expect(hand.triggers).toEqual(
    expected.map((trigger) => ({ type: "jokerTriggered", ...trigger })),
  );
}

describe("Safety Net", () => {
  it.each<{ card: Rank; total: number }>([
    { card: "6", total: 22 },
    { card: "7", total: 23 },
  ])("scores $total chips without the bonus for 21, and beats 20", ({ card, total }) => {
    const hand = playHand(["safetyNet"], ["10", "6", card], ["10", "10"], [HIT]);
    expect(hand.outcome).toMatchObject({ result: "win", chips: total, mult: 1, score: total });
    expectTriggers(hand, [SAVED]);
  });

  it("reports the prevented bust when the turn ends, before the dealer plays", () => {
    const { events } = playHand(["safetyNet"], ["10", "6", "6"], ["10", "6", "2"], [HIT]);
    expect(eventTypes(events)).toEqual([
      "cardDealt",
      "jokerTriggered",
      "holeCardRevealed",
      "cardDealt",
      "handFinished",
    ]);
  });

  it("still busts at 24", () => {
    const hand = playHand(["safetyNet"], ["10", "6", "8"], ["10", "10"], [HIT]);
    expect(eventTypes(hand.events)).toContain("bust");
    expect(hand.outcome).toMatchObject({ result: "loss", score: 0 });
    expectTriggers(hand, []);
  });

  it("does nothing at exactly 21, which keeps its bonus", () => {
    const hand = playHand(["safetyNet"], ["10", "6", "5"], ["10", "10"], [HIT]);
    expect(hand.outcome).toMatchObject({ chips: 31, score: 31 });
    expectTriggers(hand, []);
  });

  it("pushes 23 against 21 for half of the 23 chips", () => {
    const hand = playHand(["safetyNet"], ["10", "6", "7"], ["10", "6", "5"], [HIT]);
    expect(hand.outcome).toMatchObject({ result: "push", chips: 23, mult: 0.5, score: 11 });
    expectTriggers(hand, [SAVED]);
  });

  it("loses with 22 against a dealer natural, and lists no joker for the lost hand", () => {
    const hand = playHand(["safetyNet"], ["10", "6", "6"], ["A", "K"], [HIT]);
    expect(hand.outcome).toMatchObject({ result: "loss", isNatural: false, score: 0 });
    expect(hand.outcome.jokerTriggers).toEqual([]);
    expect(hand.triggers).toEqual([{ type: "jokerTriggered", ...SAVED }]);
  });

  it("does not make an ace count as 11 above 21", () => {
    // 11 + 5 + 6 would be 22, so the ace counts 1 and the turn goes on at 12.
    const start = createTestState(["A", "5", "6"], ["9", "8"], { jokers: ["safetyNet"] });
    expect(play(start, DEAL, HIT).state.phase).toBe("playerTurn");
  });

  it("does not help the dealer", () => {
    const hand = playHand(["safetyNet"], ["10", "2"], ["10", "6", "6"], [STAND]);
    expect(hand.outcome).toMatchObject({ result: "win", score: 12 });
  });

  it("works with Plain Faces: 5 + 10 + 7 is 22", () => {
    const hand = playHand(["safetyNet"], ["K", "10", "7"], ["10", "9"], [HIT], {
      tableNumber: 2,
      tableRules: [null, "plainFaces", "houseEdge"],
    });
    expect(hand.outcome).toMatchObject({ result: "win", chips: 22, mult: 1, score: 22 });
    expectTriggers(hand, [SAVED]);
  });
});

describe("Lucky Seven", () => {
  it.each<{ player: Rank[]; actions: Action[]; mult: number; score: number }>([
    { player: ["7", "10"], actions: [STAND], mult: 4, score: 17 * 4 },
    { player: ["7", "7", "5"], actions: [HIT, STAND], mult: 7, score: 19 * 7 },
    { player: ["7", "7", "7"], actions: [HIT], mult: 10, score: 31 * 10 },
  ])("adds 3 for each 7 in $player", ({ player, actions, mult, score }) => {
    const hand = playHand(["luckySeven"], player, ["10", "6", "10"], actions);
    expect(hand.outcome).toMatchObject({ mult, score });
    expectTriggers(hand, [multAdded("luckySeven", mult - 1)]);
  });

  it("counts only the final hand after a swap", () => {
    const hand = playHand(
      ["luckySeven"],
      ["7", "10", "9"],
      ["10", "8"],
      [{ type: "swap", cardId: "player-0" }, STAND],
    );
    expect(hand.outcome).toMatchObject({ mult: 1, score: 19 });
    expectTriggers(hand, []);
  });

  it.each<{ name: string; dealer: Rank[]; score: number }>([
    { name: "a push", dealer: ["10", "7"], score: 8 },
    { name: "a loss", dealer: ["10", "8"], score: 0 },
  ])("does nothing on $name", ({ dealer, score }) => {
    const hand = playHand(["luckySeven"], ["7", "10"], dealer, [STAND]);
    expect(hand.outcome.score).toBe(score);
    expectTriggers(hand, []);
  });
});

describe("Full Grip", () => {
  it.each<{ player: Rank[]; mult: number; score: number }>([
    { player: ["2", "3", "4", "10"], mult: 1, score: 19 },
    { player: ["2", "3", "4", "5", "6"], mult: 6, score: 20 * 6 },
    { player: ["2", "3", "4", "2", "3", "6"], mult: 6, score: 20 * 6 },
  ])("gives mult $mult for $player", ({ player, mult, score }) => {
    const hits = player.slice(2).map(() => HIT);
    const hand = playHand(["fullGrip"], player, ["10", "8"], [...hits, STAND]);
    expect(hand.outcome).toMatchObject({ mult, score });
    expectTriggers(hand, mult === 6 ? [multAdded("fullGrip", 5)] : []);
  });

  it("does nothing on a push", () => {
    const hand = playHand(
      ["fullGrip"],
      ["2", "3", "4", "5", "4"],
      ["10", "8"],
      [HIT, HIT, HIT, STAND],
    );
    expect(hand.outcome).toMatchObject({ result: "push", score: 9 });
    expectTriggers(hand, []);
  });
});

describe("Hot Streak", () => {
  /** Plays hands of 19 against the given dealer hands and returns the mult of each. */
  function playStreak(dealerHands: readonly (readonly [Rank, Rank])[]) {
    let state = createTestState(
      dealerHands.flatMap((): Rank[] => ["10", "9"]),
      dealerHands.flat(),
      { jokers: ["hotStreak"], targetScore: 999 },
    );
    return dealerHands.map(() => {
      state = play(state, DEAL, STAND).state;
      return state.hand?.outcome?.mult;
    });
  }

  it("adds 1 for each win directly before", () => {
    expect(
      playStreak([
        ["10", "8"],
        ["10", "8"],
        ["10", "8"],
        ["10", "8"],
      ]),
    ).toEqual([1, 2, 3, 4]);
  });

  it("starts again after a push", () => {
    const hands = playStreak([
      ["10", "8"],
      ["10", "8"],
      ["10", "9"],
      ["10", "8"],
      ["10", "8"],
    ]);
    expect(hands).toEqual([1, 2, 0.5, 1, 2]);
  });

  it("starts again after a loss", () => {
    const hands = playStreak([
      ["10", "8"],
      ["10", "8"],
      ["10", "10"],
      ["10", "8"],
      ["10", "8"],
    ]);
    expect(hands).toEqual([1, 2, 0, 1, 2]);
  });

  it("triggers only with a streak, and adds to the mult of a natural", () => {
    const first = playHand(["hotStreak"], ["10", "9"], ["10", "8"], [STAND]);
    expectTriggers(first, []);
    // (21 + 10) x (2 + 2)
    const natural = playHand(["hotStreak"], ["A", "K"], ["10", "8"], [], { winStreak: 2 });
    expect(natural.outcome).toMatchObject({ mult: 4, score: 124 });
    expectTriggers(natural, [multAdded("hotStreak", 2)]);
  });

  it("starts again at a new table", () => {
    const shop: GameState = { ...createTestState([], []), phase: "shop", winStreak: 3 };
    expect(play(shop, { type: "leaveShop" }).state.winStreak).toBe(0);
  });
});

describe("High Roller", () => {
  it("triples a won double down", () => {
    const hand = playHand(["highRoller"], ["5", "6", "9"], ["10", "8"], [DOUBLE]);
    expect(hand.outcome).toMatchObject({ chips: 20, doubleDownMult: 3, mult: 3, score: 60 });
    expectTriggers(hand, [TRIPLED]);
  });

  it.each<{ name: string; dealer: Rank[]; actions: Action[]; score: number }>([
    { name: "without a double down", dealer: ["10", "8"], actions: [HIT, STAND], score: 20 },
    { name: "on a push", dealer: ["10", "10"], actions: [DOUBLE], score: 10 },
    { name: "on a loss", dealer: ["10", "6", "5"], actions: [DOUBLE], score: 0 },
  ])("does nothing $name", ({ dealer, actions, score }) => {
    const hand = playHand(["highRoller"], ["5", "6", "9"], dealer, actions);
    expect(hand.outcome.score).toBe(score);
    expectTriggers(hand, []);
  });
});

describe("several jokers", () => {
  it("add mult before double down multiplies, whichever was bought first", () => {
    // 7 + 4 + 10 is a drawn 21: (21 + 10) x (1 + 3) x 3
    const expected = { isNatural: false, chips: 31, mult: 12, score: 372 };
    const orders: JokerId[][] = [
      ["highRoller", "luckySeven"],
      ["luckySeven", "highRoller"],
    ];
    for (const jokers of orders) {
      const hand = playHand(jokers, ["7", "4", "10"], ["10", "8"], [DOUBLE]);
      expect(hand.outcome).toMatchObject(expected);
      expectTriggers(hand, [multAdded("luckySeven", 3), TRIPLED]);
    }
  });

  it("add mult before a normal double down as well", () => {
    const hand = playHand(["luckySeven"], ["7", "4", "9"], ["10", "8"], [DOUBLE]);
    expect(hand.outcome).toMatchObject({ chips: 20, doubleDownMult: 2, mult: 8, score: 160 });
  });

  it("count in the order of purchase", () => {
    // 2 + 3 + 7 + 4 + 7 is 23 with five cards: 23 x (1 + 5 + 1 + 6)
    const hand = playHand(
      ["fullGrip", "hotStreak", "safetyNet", "luckySeven"],
      ["2", "3", "7", "4", "7"],
      ["10", "8"],
      [HIT, HIT, HIT],
      { winStreak: 1 },
    );
    expect(hand.outcome).toMatchObject({ result: "win", chips: 23, mult: 13, score: 299 });
    expectTriggers(hand, [
      SAVED,
      multAdded("fullGrip", 5),
      multAdded("hotStreak", 1),
      multAdded("luckySeven", 6),
    ]);
  });
});
