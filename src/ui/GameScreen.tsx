import { useRef } from "react";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { useMenuStore } from "../store/menuStore";
import { JokerList } from "./JokerList";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";
import { ScoringHelp } from "./ScoringHelp";
import { Shop } from "./Shop";
import { TableScreen } from "./TableScreen";
import { useFocusAfterPlayback } from "./useFocusAfterPlayback";

export function GameScreen() {
  const { seed, game } = useGameStore();
  const togglePause = useMenuStore((state) => state.togglePause);
  const playArea = useRef<HTMLDivElement>(null);
  useFocusAfterPlayback(playArea);
  const isInShop = game.phase === "shop";

  return (
    <div className="screen">
      <h1 className="sr-only">Overdraw</h1>
      {!isInShop && (
        <div className="title">
          <PixelText look="title">{`Tisch ${game.tableNumber} von ${TABLE_COUNT}`}</PixelText>
        </div>
      )}

      <div ref={playArea} className="play-area">
        {isInShop ? <Shop /> : <TableScreen />}
      </div>

      <JokerList />

      <div className="top-right">
        <details className="help">
          <summary className="plate">
            <PixelText look="label">So wird gespielt</PixelText>
          </summary>
          <div className="help-page">
            <ScoringHelp />
            <PixelText look="dim">{`Seed: ${seed}`}</PixelText>
          </div>
        </details>
        <Plate onClick={togglePause}>
          <PixelText look="label">Pause</PixelText>
        </Plate>
      </div>
    </div>
  );
}
