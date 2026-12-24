import { create } from "zustand";
import { applyAction, type Action, type GameEvent } from "../engine/actions";
import { createInitialState, type GameState } from "../engine/state";
import { applyEvent, EMPTY_TABLE, isVisible, type TableView } from "./tableView";

const EVENT_PAUSE_MS = 380;

interface GameStore {
  readonly seed: string;
  readonly game: GameState;
  readonly view: TableView;
  /** True while events are still being shown. No action is possible until then. */
  readonly isPlaying: boolean;
  act(action: Action): void;
  startNewTable(): void;
}

/** Changes with every new table, so that a running playback notices and stops. */
let playbackId = 0;

export const useGameStore = create<GameStore>()((set, get) => {
  async function play(events: readonly GameEvent[]) {
    const id = ++playbackId;
    const pause = prefersReducedMotion() ? 0 : EVENT_PAUSE_MS;
    for (const event of events) {
      set(({ view }) => ({ view: applyEvent(view, event) }));
      if (pause > 0 && isVisible(event)) await wait(pause);
      if (id !== playbackId) return;
    }
    set({ isPlaying: false });
  }

  return {
    ...createTable(readSeedFromUrl() ?? createSeed()),
    act(action) {
      const { game, view, isPlaying } = get();
      if (isPlaying) return;
      const result = applyAction(game, action);
      if (!result.ok) return;
      const start = action.type === "deal" ? { ...EMPTY_TABLE, score: view.score } : view;
      set({ game: result.state, view: start, isPlaying: true });
      void play(result.events);
    },
    startNewTable() {
      playbackId++;
      set(createTable(createSeed()));
    },
  };
});

function createTable(seed: string) {
  return { seed, game: createInitialState(seed), view: EMPTY_TABLE, isPlaying: false };
}

/** `?seed=...` replays a known table, for tests and bug reports. */
function readSeedFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get("seed");
}

function createSeed(): string {
  return crypto.randomUUID().slice(0, 8);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
