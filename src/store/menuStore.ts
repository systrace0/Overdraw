import { create } from "zustand";
import { hasSeedInUrl, useGameStore } from "./gameStore";
import { useSwapStore } from "./swapStore";

/** Null while the player is in a run and no menu is open. */
export type Menu = "home" | "pause" | "leave" | null;

interface MenuStore {
  readonly menu: Menu;
  /** Starts the run that is waiting behind the home screen. */
  startRun(): void;
  /** Opens or closes the pause menu. It does nothing on the home screen. */
  togglePause(): void;
  /** Asks before the run is lost. */
  askToLeave(): void;
  leaveRun(): void;
}

export const useMenuStore = create<MenuStore>()((set) => ({
  // A link to a certain run leads straight to its table.
  menu: hasSeedInUrl() ? null : "home",
  startRun: () => set({ menu: null }),
  togglePause: () =>
    set(({ menu }) => {
      if (menu === "home") return {};
      // Going back from the question leads to the menu it came from.
      if (menu === "leave") return { menu: "pause" };
      return { menu: menu === "pause" ? null : "pause" };
    }),
  askToLeave: () => set({ menu: "leave" }),
  leaveRun() {
    useSwapStore.getState().cancel();
    useGameStore.getState().startNewRun();
    set({ menu: "home" });
  },
}));

useMenuStore.subscribe(({ menu }) => {
  useGameStore.getState().setPaused(menu === "pause" || menu === "leave");
});
