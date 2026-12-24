import type { MouseEvent } from "react";
import { useGameStore } from "../store/gameStore";
import { useMenuStore } from "../store/menuStore";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";

/** The home screen and the pause menu. Behind them, the table is out of focus. */
export function MenuScreen() {
  const { menu, startRun, togglePause, askToLeave, leaveRun } = useMenuStore();
  const isRunOver = useGameStore(({ game }) => game.phase === "runWon" || game.phase === "runLost");
  switch (menu) {
    case null:
      return null;
    case "home":
      return (
        <div className="menu menu-home" onClickCapture={ignoreSecondClick}>
          <h1>
            <PixelText look="logo">Overdraw</PixelText>
          </h1>
          <Plate autoFocus onClick={startRun}>
            <PixelText look="menu">Deal</PixelText>
          </Plate>
        </div>
      );
    case "pause":
      return (
        <div
          key={menu}
          onClickCapture={ignoreSecondClick}
          className="menu"
          role="dialog"
          aria-modal="true"
          aria-label="Pause"
        >
          <h2>
            <PixelText look="logo">Pause</PixelText>
          </h2>
          <Plate autoFocus onClick={togglePause}>
            <PixelText look="menu">Weitermachen</PixelText>
          </Plate>
          <Plate onClick={askToLeave}>
            <PixelText look="menu">Spiel verlassen</PixelText>
          </Plate>
        </div>
      );
    case "leave":
      return (
        <div
          key={menu}
          onClickCapture={ignoreSecondClick}
          className="menu"
          role="alertdialog"
          aria-modal="true"
          aria-label="Bist du sicher?"
        >
          <h2>
            <PixelText look="announcement">Bist du sicher?</PixelText>
          </h2>
          {!isRunOver && <PixelText>Dein Run geht dabei verloren.</PixelText>}
          {/* The safe answer comes first and has the focus. */}
          <Plate autoFocus onClick={togglePause}>
            <PixelText look="menu">Nein, zurück</PixelText>
          </Plate>
          <Plate onClick={leaveRun}>
            <PixelText look="menu">Ja, verlassen</PixelText>
          </Plate>
        </div>
      );
  }
}

/** The next menu shows up under the pointer, so a double click would also answer its question. */
function ignoreSecondClick(event: MouseEvent) {
  if (event.detail > 1) event.stopPropagation();
}
