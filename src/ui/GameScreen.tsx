import { useRef } from "react";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";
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
          Table {game.tableNumber} of {TABLE_COUNT}
          {isInShop ? " cleared" : `: reach ${game.targetScore} points before you run out of hands`}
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

      <aside className="players">
        <div className="player">
          <span>You</span>
          {!isInShop && (
            <strong data-testid="score">
              {view.score} / {game.targetScore}
            </strong>
          )}
          <span data-testid="cash">Cash: ${game.cash}</span>
          {!isInShop && (
            <span className="player-status">
              Hands left: {game.handsLeft} · Swaps left: {game.swapsLeft}
            </span>
          )}
        </div>
      </aside>

      <ScoringHelp />
      <p className="seed">Seed: {seed}</p>
    </div>
  );
}
