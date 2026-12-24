import { lazy, Suspense, useRef } from "react";
import { useMenuStore } from "./store/menuStore";
import { GameScreen } from "./ui/GameScreen";
import { MenuScreen } from "./ui/MenuScreen";
import { usePause } from "./ui/usePause";
import { usePixelSize } from "./ui/usePixelSize";

// Three.js is large, so the UI shows up first and the scene follows.
const TableScene = lazy(() => import("./scene/TableScene"));

export function App() {
  const menu = useMenuStore((state) => state.menu);
  const game = useRef<HTMLDivElement>(null);
  usePixelSize();
  usePause(game);
  return (
    <main
      className={menu ? "app app-blurred" : "app"}
      // Focus moves on to the next button, so a held Enter key would play the game by itself.
      onKeyDown={(event) => {
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
    >
      <Suspense fallback={null}>
        <TableScene />
      </Suspense>
      {/* Behind a menu, the game can be seen but not used. */}
      <div ref={game} inert={menu !== null}>
        {menu !== "home" && <GameScreen />}
      </div>
      <MenuScreen />
    </main>
  );
}
