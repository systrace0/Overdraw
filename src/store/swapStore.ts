import { create } from "zustand";
import { useGameStore } from "./gameStore";

interface SwapStore {
  /** Whether the player is choosing a card to swap. */
  readonly isChoosing: boolean;
  /** The card that the pointer or the keyboard focus is on. */
  readonly markedId: string | null;
  toggle(): void;
  cancel(): void;
  mark(cardId: string | null): void;
  swap(cardId: string): void;
}

/** Shared, because a card can be chosen on the table and with a button. */
export const useSwapStore = create<SwapStore>()((set, get) => ({
  isChoosing: false,
  markedId: null,
  toggle: () => set(({ isChoosing }) => ({ isChoosing: !isChoosing, markedId: null })),
  cancel: () => set({ isChoosing: false, markedId: null }),
  mark: (markedId) => set({ markedId }),
  swap(cardId) {
    if (!get().isChoosing) return;
    set({ isChoosing: false, markedId: null });
    useGameStore.getState().act({ type: "swap", cardId });
  },
}));
