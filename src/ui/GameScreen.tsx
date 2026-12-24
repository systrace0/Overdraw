import { useRef } from "react";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { DitherSetting } from "./DitherSetting";
import { JokerList } from "./JokerList";
import { PixelText } from "./PixelText";
import { ScoringHelp } from "./ScoringHelp";
import { Shop } from "./Shop";
import { TableScreen } from "./TableScreen";
import { useFocusAfterPlayback } from "./useFocusAfterPlayback";
import { usePixelSize } from "./usePixelSize";

export function GameScreen() {
  const { seed, game } = useGameStore();
  const playArea = useRef<HTMLDivElement>(null);
  useFocusAfterPlayback(playArea);
  usePixelSize();
  const isInShop = game.phase === "shop";

  return (
    <div className="screen">
      <h1 className="sr-only">Overdraw</h1>
      {!isInShop && (
        <div className="title">
          <PixelText look="title">{`Tisch ${game.tableNumber} von ${TABLE_COUNT}`}</PixelText>
        </div>
      )}

      {/* Focus moves on to the next button, so a held Enter key would play the game by itself. */}
      <div
        ref={playArea}
        onKeyDown={(event) => {
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
      >
        {isInShop ? <Shop /> : <TableScreen />}
      </div>

      <JokerList />

      <details className="help">
        <summary className="plate">
          <PixelText look="label">So wird gespielt</PixelText>
        </summary>
        <div className="help-page">
          <ScoringHelp />
          <DitherSetting />
          <PixelText look="dim">{`Seed: ${seed}`}</PixelText>
        </div>
      </details>
    </div>
  );
}
