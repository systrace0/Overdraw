import { expect, it } from "vitest";
import { TABLE_COUNT } from "../src/engine/state";
import { playSimply } from "./bot";
import { compare, createReport, EXPERIMENTS, getSynergy } from "./experiments";
import { isWon, simulateRun, type Player, type RunResult } from "./simulate";

const BEGINNER: Player = { play: playSimply, plan: { buysJokers: true, removesCards: true } };

function createRun(...cleared: boolean[]): RunResult {
  const tables = cleared.map((isCleared) => ({ rule: null, isCleared, handsPlayed: 3, cash: 5 }));
  return { tables, triggers: new Map() };
}

it("the same seed always gives the same run", () => {
  expect(simulateRun("test", BEGINNER)).toEqual(simulateRun("test", BEGINNER));
});

it("a run ends with its first lost table or with the last one", () => {
  for (let i = 0; i < 200; i++) {
    const { tables } = simulateRun(`test-${i}`, BEGINNER);
    const lost = tables.findIndex(({ isCleared }) => !isCleared);
    expect(tables).toHaveLength(lost === -1 ? TABLE_COUNT : lost + 1);
    for (const { handsPlayed } of tables) expect(handsPlayed).toBeLessThanOrEqual(5);
  }
});

it("only a run with every table cleared is won", () => {
  expect(isWon(createRun(true, true, true))).toBe(true);
  expect(isWon(createRun(true, true, false))).toBe(false);
  expect(isWon(createRun(true, true))).toBe(false);
});

it("compares two experiments seed by seed", () => {
  const won = createRun(true, true, true);
  const lost = createRun(false);
  expect(compare([won, won, lost, lost], [won, lost, lost, lost]).mean).toBe(25);
  // Without any difference there is nothing left to luck.
  expect(compare([won, lost], [won, lost])).toEqual({ mean: 0, margin: 0 });
});

it("synergy is what a pair gains beyond both jokers alone", () => {
  const won = [createRun(true, true, true)];
  const lost = [createRun(false)];
  expect(getSynergy(won, lost, lost, lost).mean).toBe(100);
  expect(getSynergy(won, won, lost, lost).mean).toBe(0);
  expect(getSynergy(won, won, won, lost).mean).toBe(-100);
});

it("the report covers every experiment", () => {
  const runs = [createRun(true, true, true), createRun(true, false)];
  const results = Object.fromEntries(Object.keys(EXPERIMENTS).map((name) => [name, runs]));
  const report = createReport(results);
  expect(report).toContain("| Expert without the shop | 50.0 %");
  expect(report).toContain("Lucky Seven");
  expect(report).not.toMatch(/NaN|undefined/);
});
