import { useMenuStore } from "../store/menuStore";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";

/** The home screen and the pause menu. Behind them, the table is out of focus. */
export function MenuScreen() {
  const { menu, startRun, togglePause, askToLeave, leaveRun } = useMenuStore();
  switch (menu) {
    case null:
      return null;
    case "home":
      return (
        <div className="menu menu-home">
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
        <div key={menu} className="menu" role="dialog" aria-modal="true" aria-label="Pause">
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
          className="menu"
          role="alertdialog"
          aria-modal="true"
          aria-label="Bist du sicher?"
        >
          <h2>
            <PixelText look="announcement">Bist du sicher?</PixelText>
          </h2>
          <PixelText>Dein Run geht dabei verloren.</PixelText>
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
