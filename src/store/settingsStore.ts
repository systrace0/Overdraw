import { create } from "zustand";

export const DITHER_STRENGTHS = ["off", "light", "strong"] as const;
export type DitherStrength = (typeof DITHER_STRENGTHS)[number];

const DITHER_KEY = "overdraw.dither";

interface SettingsStore {
  readonly dither: DitherStrength;
  setDither(dither: DitherStrength): void;
}

/** What the player prefers on this device. It has nothing to do with a run. */
export const useSettingsStore = create<SettingsStore>()((set) => ({
  dither: readDither(),
  setDither(dither) {
    set({ dither });
    try {
      localStorage.setItem(DITHER_KEY, dither);
    } catch {
      // Browsers can block storage. The choice then lasts until the page is closed.
    }
  },
}));

function readDither(): DitherStrength {
  try {
    const saved = localStorage.getItem(DITHER_KEY);
    return DITHER_STRENGTHS.find((strength) => strength === saved) ?? "strong";
  } catch {
    return "strong";
  }
}
