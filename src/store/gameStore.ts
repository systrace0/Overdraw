import { create } from "zustand";
import { applyAction, type Action, type GameEvent } from "../engine/actions";
import { createInitialState, type GameState } from "../engine/state";
import { applyEvent, EMPTY_TABLE, isVisible, prepareView, type TableView } from "./tableView";

const EVENT_PAUSE_MS = 380;
/** Keeps a double click from also pressing the button that appears next. */
const MIN_INPUT_BLOCK_MS = 250;

interface GameStore {
  readonly seed: string;
  /**
   * The engine state on screen. An action changes it only after its events were shown, because
   * the new state would give away the result.
   */
  readonly game: GameState;
  readonly view: TableView;
  /** True while events are still being shown. No action is possible until then. */
  readonly isPlaying: boolean;
  /** Holds the events back, so that nothing happens behind the pause menu. */
  readonly isPaused: boolean;
  setPaused(isPaused: boolean): void;
  act(action: Action): void;
  startNewRun(): void;
}

/** Changes with every new run, so that a running playback notices and stops. */
let playbackId = 0;

export const useGameStore = create<GameStore>()((set, get) => {
  async function play(events: readonly GameEvent[], nextGame: GameState) {
    const id = ++playbackId;
    const minimumBlock = wait(MIN_INPUT_BLOCK_MS);
    const pause = prefersReducedMotion() ? 0 : EVENT_PAUSE_MS;
    for (const event of events) {
      set(({ view }) => ({ view: applyEvent(view, event) }));
      if (pause > 0 && isVisible(event)) await wait(pause);
      await untilResumed();
      if (id !== playbackId) return;
    }
    await minimumBlock;
    if (id !== playbackId) return;
    set({ game: nextGame, isPlaying: false });
  }

  return {
    ...createRun(readSeedFromUrl() ?? createSeed()),
    isPaused: false,
    setPaused: (isPaused) => set({ isPaused }),
    act(action) {
      const { game, view, isPlaying } = get();
      if (isPlaying) return;
      const result = applyAction(game, action);
      if (!result.ok) return;
      set({ view: prepareView(view, action), isPlaying: true });
      void play(result.events, result.state);
    },
    startNewRun() {
      const run = createRun(createSeed());
      set({ ...run, isPlaying: true });
      void play([], run.game);
    },
  };
});

function untilResumed(): Promise<void> {
  return new Promise((resolve) => {
    if (!useGameStore.getState().isPaused) return resolve();
    const stop = useGameStore.subscribe(({ isPaused }) => {
      if (isPaused) return;
      stop();
      resolve();
    });
  });
}

function createRun(seed: string) {
  return { seed, game: createInitialState(seed), view: EMPTY_TABLE, isPlaying: false };
}

/** `?seed=...` replays a known run, for tests and bug reports. */
function readSeedFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get("seed");
}

export function hasSeedInUrl(): boolean {
  return readSeedFromUrl() !== null;
}

function createSeed(): string {
  // Unlike randomUUID, this also works on plain HTTP in a local network.
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return value.toString(16).padStart(8, "0");
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
