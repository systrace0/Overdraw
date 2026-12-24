import { useRef } from "react";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { DitherSetting } from "./DitherSetting";
import { formatCash } from "./format";
import { JokerList } from "./JokerList";
import { ScoringHelp } from "./ScoringHelp";
import { Shop } from "./Shop";
import { TableScreen } from "./TableScreen";
import { useFocusAfterPlayback } from "./useFocusAfterPlayback";

export function GameScreen() {
  const { seed, game, view } = useGameStore();
  const playArea = useRef<HTMLDivElement>(null);
  useFocusAfterPlayback(playArea);
  const isInShop = game.phase === "shop";

  return (
    <div className="screen">
      <header className="title">
        <h1>Overdraw</h1>
        <p>
          Tisch {game.tableNumber} von {TABLE_COUNT}
          {isInShop
            ? " geschafft"
            : `: Hol ${game.targetScore} Punkte, bevor dir die Hände ausgehen`}
        </p>
      </header>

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

      {/* The shop shows the cash itself, next to what it sells. */}
      {!isInShop && (
        <aside className="players">
          <div className="player">
            <span>Du</span>
            <strong data-testid="score">
              {view.score} / {game.targetScore}
            </strong>
            <span data-testid="cash">{formatCash(game.cash)}</span>
            <span className="player-status">Übrige Hände: {game.handsLeft}</span>
            <span className="player-status">Übrige Swaps: {game.swapsLeft}</span>
          </div>
        </aside>
      )}

      <ScoringHelp />
      <footer className="footer">
        <DitherSetting />
        <span>Seed: {seed}</span>
      </footer>
    </div>
  );
}
