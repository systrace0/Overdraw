import { useEffect, useRef, type RefObject } from "react";
import { useMenuStore } from "../store/menuStore";

/** Opens and closes the pause menu with Escape, and brings the focus back to `area` afterwards. */
export function usePause(area: RefObject<HTMLElement | null>) {
  const menu = useMenuStore((state) => state.menu);
  const lastFocus = useRef<Element | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // A held key would open and close the menu again and again.
      if (event.key === "Escape" && !event.repeat) useMenuStore.getState().togglePause();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The store reports a change before React updates the page, so the focus is still there.
  useEffect(
    () =>
      useMenuStore.subscribe((_, previous) => {
        if (previous.menu === null) lastFocus.current = document.activeElement;
      }),
    [],
  );

  useEffect(() => {
    if (menu === null && wasOpen.current) {
      const old = lastFocus.current;
      const canReturn = old?.isConnected && old !== document.body && !old.matches(":disabled");
      // While events play there may be no button yet. The focus then follows after the playback.
      const next = canReturn ? old : area.current?.querySelector(".play-area button:enabled");
      if (next instanceof HTMLElement) next.focus();
    }
    wasOpen.current = menu !== null;
  }, [area, menu]);
}
