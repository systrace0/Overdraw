import { describe, expect, it } from "vitest";
import type { Action, GameEvent } from "../actions";
import type { Rank } from "../cards";
import { evaluateFor, getTableRule, getVisibleDealerCards } from "../rules";
import { createRandomStreams } from "../random";
import { createInitialState, type GameState } from "../state";
import { createTestCards, createTestState, eventTypes, play } from "../test-helpers";
import { TABLE_RULES, type TableRuleId } from "./tableRules";

const DEAL: Action = { type: "deal" };
const HIT: Action = { type: "hit" };
const STAND: Action = { type: "stand" };

function startWith(
  rule: TableRuleId | null,
  player: readonly Rank[],
  dealer: readonly Rank[],
  overrides: Partial<GameState> = {},
) {
  return createTestState(player, dealer, {
    tableRules: [rule, null, null],
    targetScore: 999,
    ...overrides,
  });
}

function outcomeOf({ hand }: GameState) {
  return hand?.outcome;
}

describe("the rules of a run", () => {
  it("are none, a random normal rule and the boss rule, fixed from the start", () => {
    const seconds = new Set<TableRuleId | null | undefined>();
    for (let i = 0; i < 50; i++) {
      const { tableRules, random } = createInitialState(`rules-${i}`);
      expect(createInitialState(`rules-${i}`)).toMatchObject({ tableRules, random });
      expect(tableRules).toHaveLength(3);
      expect([tableRules[0], tableRules[2]]).toEqual([null, "houseEdge"]);
      seconds.add(tableRules[1]);
    }
    expect([...seconds].sort()).toEqual(["blindDealer", "plainFaces"]);
  });

  it("use up numbers of the table rules stream only", () => {
    const fresh = createRandomStreams("rules");
    const { random } = createInitialState("rules");
    expect(random.tableRules).not.toEqual(fresh.tableRules);
    expect(random.shop).toEqual(fresh.shop);
  });

  it("can be looked up for the current and any other table", () => {
    const state = createTestState([], [], { tableRules: [null, "plainFaces", "houseEdge"] });
    expect(getTableRule(state)).toBeNull();
    expect(getTableRule(state, 2)).toBe(TABLE_RULES.plainFaces);
    expect(getTableRule({ ...state, tableNumber: 3 })).toBe(TABLE_RULES.houseEdge);
  });

  it("apply only at their own table", () => {
    const state = createTestState(["K", "9"], ["K", "8"], {
      tableRules: [null, "plainFaces", "houseEdge"],
      targetScore: 999,
    });
    expect(outcomeOf(play(state, DEAL, STAND).state)).toMatchObject({ result: "win", chips: 19 });
  });
});

describe("Plain Faces", () => {
  it("counts face cards as 5 for the player", () => {
    const { state } = play(startWith("plainFaces", ["K", "9"], ["10", "3", "10"]), DEAL, STAND);
    expect(outcomeOf(state)).toMatchObject({ result: "win", chips: 14, score: 14 });
  });

  it("counts face cards as 5 for the dealer, who draws on accordingly", () => {
    const { state } = play(startWith("plainFaces", ["10", "9"], ["K", "Q", "J", "2"]), DEAL, STAND);
    expect(state.hand?.dealerCards).toHaveLength(4);
    expect(outcomeOf(state)).toMatchObject({ result: "win", score: 19 });
  });

  it("makes an ace and a face card 16 instead of a natural", () => {
    const { state } = play(startWith("plainFaces", ["A", "K", "4"], ["A", "Q", "3"]), DEAL);
    expect(state.phase).toBe("playerTurn");
    expect(evaluateFor(state, "player", state.hand?.playerCards ?? []).total).toBe(16);
    // 11 + 5 + 4 is 20 against 11 + 5 + 3.
    const outcome = outcomeOf(play(state, HIT, STAND).state);
    expect(outcome).toMatchObject({ result: "win", isNatural: false, score: 20 });
  });

  it("leaves an ace and a 10 a natural", () => {
    const { state } = play(startWith("plainFaces", ["A", "10"], ["A", "K"]), DEAL);
    expect(outcomeOf(state)).toMatchObject({ result: "win", isNatural: true, score: 62 });
  });
});

describe("Blind Dealer", () => {
  /** The faceDown flags of the dealer's dealt cards, in order. */
  function dealtFaceDown(events: readonly GameEvent[]) {
    return events.flatMap((e) => (e.type === "cardDealt" && e.to === "dealer" ? [e.faceDown] : []));
  }

  it("shows no dealer card until the player's turn ends, whatever the player does", () => {
    const start = startWith("blindDealer", ["2", "3", "4", "5", "6"], ["10", "6", "2"]);
    expect(getVisibleDealerCards(start)).toEqual([]);

    const dealt = play(start, DEAL);
    expect(dealtFaceDown(dealt.events)).toEqual([true, true]);
    expect(getVisibleDealerCards(dealt.state)).toEqual([]);

    const hit = play(dealt.state, HIT);
    expect(eventTypes(hit.events)).toEqual(["cardDealt"]);
    expect(getVisibleDealerCards(hit.state)).toEqual([]);

    const swapped = play(hit.state, { type: "swap", cardId: "player-0" });
    expect(eventTypes(swapped.events)).toEqual(["cardSwapped"]);
    expect(getVisibleDealerCards(swapped.state)).toEqual([]);

    const { state, events } = play(swapped.state, STAND);
    const [first, second, third] = createTestCards("dealer", ["10", "6", "2"]);
    expect(events.slice(0, 3)).toEqual([
      { type: "holeCardRevealed", card: first },
      { type: "holeCardRevealed", card: second },
      { type: "cardDealt", to: "dealer", card: third, faceDown: false },
    ]);
    expect(getVisibleDealerCards(state)).toEqual([first, second, third]);
  });

  it.each<{ name: string; player: Rank[]; actions: Action[] }>([
    { name: "a natural", player: ["A", "K"], actions: [] },
    { name: "a bust", player: ["10", "6", "K"], actions: [HIT] },
  ])("reveals both cards after $name", ({ player, actions }) => {
    const { state, events } = play(startWith("blindDealer", player, ["9", "8"]), DEAL, ...actions);
    expect(eventTypes(events).filter((type) => type === "holeCardRevealed")).toHaveLength(2);
    expect(getVisibleDealerCards(state)).toHaveLength(2);
  });

  it("is off at a table without a rule", () => {
    const { state, events } = play(startWith(null, ["2", "3"], ["9", "8"]), DEAL);
    expect(dealtFaceDown(events)).toEqual([false, true]);
    expect(getVisibleDealerCards(state)).toHaveLength(1);
  });
});

describe("House Edge", () => {
  it.each<{ name: string; dealer: Rank[]; drawn: number }>([
    { name: "draws at 17", dealer: ["10", "7", "2"], drawn: 1 },
    { name: "draws at a soft 17", dealer: ["A", "6", "2"], drawn: 1 },
    { name: "stands on 18", dealer: ["10", "8", "2"], drawn: 0 },
    { name: "stands on a soft 18", dealer: ["A", "7", "2"], drawn: 0 },
  ])("$name", ({ dealer, drawn }) => {
    const { state } = play(startWith("houseEdge", ["10", "10"], dealer), DEAL, STAND);
    expect(state.hand?.dealerCards).toHaveLength(2 + drawn);
  });

  it("turns a push into a loss, which ends a win streak", () => {
    const start = startWith("houseEdge", ["10", "9"], ["10", "9"], { winStreak: 2 });
    const { state } = play(start, DEAL, STAND);
    expect(outcomeOf(state)).toEqual({
      result: "loss",
      isLostPush: true,
      isNatural: false,
      chips: 0,
      baseMult: 0,
      doubleDownMult: 1,
      mult: 0,
      score: 0,
      jokerTriggers: [],
    });
    expect(state.winStreak).toBe(0);
  });

  it("lets a dealer natural win against a player natural", () => {
    const { state } = play(startWith("houseEdge", ["A", "K"], ["A", "Q"]), DEAL);
    expect(outcomeOf(state)).toMatchObject({ result: "loss", isLostPush: true, isNatural: true });
  });

  it("still pays a natural against anything else", () => {
    const { state } = play(startWith("houseEdge", ["A", "K"], ["10", "9"]), DEAL);
    expect(outcomeOf(state)).toMatchObject({ result: "win", isLostPush: false, score: 62 });
  });

  it("does not mark an ordinary loss as a lost push", () => {
    const { state } = play(startWith("houseEdge", ["10", "8"], ["10", "9"]), DEAL, STAND);
    expect(outcomeOf(state)).toMatchObject({ result: "loss", isLostPush: false });
  });

  it("wins 21 against 22 with Safety Net", () => {
    const start = startWith("houseEdge", ["10", "6", "6"], ["10", "7", "4"], {
      jokers: ["safetyNet"],
    });
    const { state } = play(start, DEAL, HIT);
    expect(outcomeOf(state)).toMatchObject({ result: "loss", isLostPush: true, score: 0 });
  });
});
