import { JOKER_IDS, JOKERS, type JokerId } from "../src/engine/content/jokers";
import { TABLE_RULES } from "../src/engine/content/tableRules";
import { getTargetScore, TABLE_COUNT } from "../src/engine/state";
import { playSimply, playWell, type ShopPlan } from "./bot";
import { isWon, type Player, type RunResult } from "./simulate";

const FULL_SHOP: ShopPlan = { buysJokers: true, removesCards: true };
const NO_SHOP: ShopPlan = { buysJokers: false, removesCards: false };
const PAIRS = JOKER_IDS.flatMap((a, i) => JOKER_IDS.slice(i + 1).map((b) => [a, b] as const));

/** Every experiment changes one thing, so that its effect can be told apart. */
export const EXPERIMENTS: Readonly<Record<string, Player>> = {
  beginner: { play: playSimply, plan: FULL_SHOP },
  expert: { play: playWell, plan: FULL_SHOP },
  noShop: { play: playWell, plan: NO_SHOP },
  onlyJokers: { play: playWell, plan: { buysJokers: true, removesCards: false } },
  onlyRemoval: { play: playWell, plan: { buysJokers: false, removesCards: true } },
  ...Object.fromEntries(
    [...JOKER_IDS.map((id) => [id]), ...PAIRS].map((jokers) => [
      jokers.join("+"),
      { play: playWell, plan: NO_SHOP, jokers },
    ]),
  ),
};

export type Results = Readonly<Record<string, readonly RunResult[]>>;

/** Writes the results as Markdown, so that they can go into a pull request. */
export function createReport(results: Results): string {
  const get = (name: string) => {
    const runs = results[name];
    if (!runs) throw new Error(`There are no results for ${name}`);
    return runs;
  };
  const base = get("noShop");

  return [
    `# Balance report: ${base.length} runs per row`,
    "The number after ± is the 95 % margin of error. Between two reports, a difference has to be about 1.4 times as large, or it can be luck.",
    "## Whole runs",
    table(
      ["Player", "Runs won", ...tableNumbers().map((n) => `Table ${n} cleared`)],
      (
        [
          ["Beginner: hits below 17, buys anything", "beginner"],
          ["Expert: plays the odds, buys anything", "expert"],
          ["Expert without the shop", "noShop"],
          ["Expert who only buys jokers", "onlyJokers"],
          ["Expert who only removes cards", "onlyRemoval"],
        ] as const
      ).map(([label, name]) => [
        label,
        winRate(get(name)),
        ...tableNumbers().map((n) => clearRate(get(name), n)),
      ]),
    ),
    "## What the shop adds, for the expert",
    table(
      ["Service", "Gain"],
      [
        ["Jokers", formatGain(compare(get("onlyJokers"), base))],
        ["Card removal without jokers", formatGain(compare(get("onlyRemoval"), base))],
        ["Card removal with jokers", formatGain(compare(get("expert"), get("onlyJokers")))],
      ],
    ),
    "## Tables, for the expert with the shop",
    table(
      ["Table", "Target", "Rule", "Cleared by those who got there", "Hands to clear", "Cash after"],
      describeTables(get("expert")),
    ),
    "## Single jokers",
    "The expert owns the joker from the first table on and never visits the shop.",
    table(
      ["Joker", "Price", "Runs won", "Gain", "Gain per Eurone", "Hands it helped in"],
      JOKER_IDS.map((id) => ({ id, gain: compare(get(id), base) }))
        .sort((a, b) => b.gain.mean - a.gain.mean)
        .map(({ id, gain }) => [
          JOKERS[id].name,
          `${JOKERS[id].price}`,
          winRate(get(id)),
          formatGain(gain),
          (gain.mean / JOKERS[id].price).toFixed(1),
          percent(triggerRate(get(id), id)),
        ]),
    ),
    "## Pairs of jokers",
    "Synergy is the gain beyond the gains of both jokers alone.",
    table(
      ["Pair", "Runs won", "Synergy"],
      PAIRS.map(([a, b]) => {
        const runs = get(`${a}+${b}`);
        return { a, b, runs, synergy: getSynergy(runs, get(a), get(b), base) };
      })
        .sort((x, y) => share(y.runs, isWon) - share(x.runs, isWon))
        .map(({ a, b, runs, synergy }) => [
          `${JOKERS[a].name} + ${JOKERS[b].name}`,
          winRate(runs),
          formatGain(synergy),
        ]),
    ),
  ].join("\n\n");
}

function describeTables(runs: readonly RunResult[]): string[][] {
  return tableNumbers().flatMap((number) => {
    const visits = runs.flatMap(({ tables }) => tables[number - 1] ?? []);
    const byRule = Map.groupBy(visits, ({ rule }) => rule);
    return [...byRule].map(([rule, tables]) => {
      const cleared = tables.filter(({ isCleared }) => isCleared);
      return [
        `${number}`,
        `${getTargetScore(number)}`,
        rule ? TABLE_RULES[rule].name : "None",
        rate(tables, ({ isCleared }) => isCleared),
        average(cleared.map(({ handsPlayed }) => handsPlayed)).toFixed(1),
        average(cleared.map(({ cash }) => cash)).toFixed(1),
      ];
    });
  });
}

function tableNumbers(): number[] {
  return Array.from({ length: TABLE_COUNT }, (_, i) => i + 1);
}

function winRate(runs: readonly RunResult[]): string {
  return rate(runs, isWon);
}

/** Of all runs, also those that never got to this table. */
function clearRate(runs: readonly RunResult[], number: number): string {
  return rate(runs, ({ tables }) => tables[number - 1]?.isCleared ?? false);
}

function triggerRate(runs: readonly RunResult[], id: JokerId): number {
  const hands = runs.flatMap(({ tables }) => tables.map(({ handsPlayed }) => handsPlayed));
  const helped = runs.map(({ triggers }) => triggers.get(id) ?? 0);
  return (sum(helped) / sum(hands)) * 100;
}

export interface Gain {
  /** In percentage points. */
  readonly mean: number;
  readonly margin: number;
}

/** The difference in the win rate. Both sides played the same seeds, which removes much luck. */
export function compare(runs: readonly RunResult[], base: readonly RunResult[]): Gain {
  return measure(runs.map((_, i) => wonShare(runs, i) - wonShare(base, i)));
}

type Runs = readonly RunResult[];

/** What two jokers gain together beyond the sum of their own gains. */
export function getSynergy(both: Runs, a: Runs, b: Runs, base: Runs): Gain {
  return measure(
    both.map((_, i) => wonShare(both, i) - wonShare(a, i) - wonShare(b, i) + wonShare(base, i)),
  );
}

/** In percent, so either 0 or 100. */
function wonShare(runs: Runs, index: number): number {
  const run = runs[index];
  if (!run) throw new Error("All sides need the same number of runs");
  return isWon(run) ? 100 : 0;
}

function measure(differences: readonly number[]): Gain {
  const mean = average(differences);
  const variance = average(differences.map((value) => (value - mean) ** 2));
  return { mean, margin: 1.96 * Math.sqrt(variance / differences.length) };
}

function formatGain({ mean, margin }: Gain): string {
  return `${signed(mean)} ± ${margin.toFixed(1)}`;
}

function signed(value: number): string {
  return `${value < 0 ? "" : "+"}${value.toFixed(1)}`;
}

/** In percent. */
function share<T>(items: readonly T[], test: (item: T) => boolean): number {
  return (100 * items.filter(test).length) / items.length;
}

function rate<T>(items: readonly T[], test: (item: T) => boolean): string {
  const value = share(items, test);
  const margin = 1.96 * Math.sqrt((value * (100 - value)) / items.length);
  return `${percent(value)} ± ${margin.toFixed(1)}`;
}

function percent(value: number): string {
  return `${value.toFixed(1)} %`;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(values: readonly number[]): number {
  return values.length > 0 ? sum(values) / values.length : 0;
}

function table(head: readonly string[], rows: readonly (readonly string[])[]): string {
  return [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
}
