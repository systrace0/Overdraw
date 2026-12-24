import { useEffect } from "react";
import { createDitherTile } from "../art/dither";

/** The interface is planned for a screen of at least this many large pixels. */
const MIN_WIDTH = 640;
/** A browser window on a 1366 x 768 laptop leaves about 650 pixels, which has to be enough for 2. */
const MIN_HEIGHT = 320;

/** Sets the size of a large pixel for the whole interface, always in whole screen pixels. */
export function usePixelSize() {
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--dither", `url(${createDitherTile().toDataURL()})`);
    function update() {
      const ratio = window.devicePixelRatio || 1;
      const { innerWidth, innerHeight } = window;
      const fitting = Math.min(innerWidth / MIN_WIDTH, innerHeight / MIN_HEIGHT) * ratio;
      style.setProperty("--px", `${Math.max(1, Math.floor(fitting)) / ratio}px`);
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
}
