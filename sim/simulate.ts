import { applyAction, type Action } from "../src/engine/actions";
import type { JokerId } from "../src/engine/content/jokers";
import type { TableRuleId } from "../src/engine/content/tableRules";
import { createInitialState, TABLE_COUNT, type GameState } from "../src/engine/state";
import { shop, type Bot, type ShopPlan } from "./bot";

export interface Player {
  readonly play: Bot;
  readonly plan: ShopPlan;
  /** Jokers the player owns from the start, for free. */
  readonly jokers?: readonly JokerId[];
}

/** One visited table of a run. */
export interface TableResult {
  readonly rule: TableRuleId | null;
  readonly isCleared: boolean;
  readonly handsPlayed: number;
  /** After the payout. */
  readonly cash: number;
}

export interface RunResult {
  readonly tables: readonly TableResult[];
  /** In how many hands each joker did something. */
  readonly triggers: ReadonlyMap<JokerId, number>;
}

export function simulateRun(seed: string, player: Player): RunResult {
  let state: GameState = { ...createInitialState(seed), jokers: player.jokers ?? [] };
  const tables: TableResult[] = [];
  const triggers = new Map<JokerId, number>();
  let handsPlayed = 0;

  while (state.phase !== "runWon" && state.phase !== "runLost") {
    const action = chooseAction(state, player);
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(`Seed ${seed}: ${action.type} failed with ${result.reason}`);
    state = result.state;

    for (const event of result.events) {
      if (event.type === "tableStarted") handsPlayed = 0;
      if (event.type === "handFinished") {
        handsPlayed++;
        for (const { jokerId } of event.outcome.jokerTriggers) {
          triggers.set(jokerId, (triggers.get(jokerId) ?? 0) + 1);
        }
      }
      if (event.type === "tableCleared" || event.type === "runLost") {
        tables.push({
          rule: state.tableRules[state.tableNumber - 1] ?? null,
          isCleared: event.type === "tableCleared",
          handsPlayed,
          cash: state.cash,
        });
      }
    }
  }
  return { tables, triggers };
}

function chooseAction(state: GameState, { play, plan }: Player): Action {
  switch (state.phase) {
    case "waitingForDeal":
      return { type: "deal" };
    case "playerTurn":
      return play(state);
    case "tableCleared":
      return { type: "enterShop" };
    default:
      return shop(state, plan);
  }
}

export function isWon({ tables }: RunResult): boolean {
  return tables.length === TABLE_COUNT && tables.every(({ isCleared }) => isCleared);
}
