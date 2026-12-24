import { useEffect, useRef, type RefObject } from "react";
import { useGameStore } from "../store/gameStore";

/**
 * Buttons are disabled or replaced while events play, which drops the keyboard focus. If it was
 * inside `area` when an action started, it goes to the first enabled button there afterwards.
 */
export function useFocusAfterPlayback(area: RefObject<HTMLElement | null>) {
  const { game, isPlaying } = useGameStore();
  const hadFocus = useRef(false);

  // The store reports a change before React updates the page, so the old button is still there.
  useEffect(
    () =>
      useGameStore.subscribe((_, previous) => {
        if (previous.isPlaying) return;
        hadFocus.current = area.current?.contains(document.activeElement) ?? false;
      }),
    [area],
  );

  useEffect(() => {
    if (isPlaying || !hadFocus.current) return;
    const active = document.activeElement;
    const isFocusLost = !active || active === document.body || active.matches(":disabled");
    if (isFocusLost) area.current?.querySelector<HTMLElement>("button:enabled")?.focus();
  }, [area, game, isPlaying]);
}
