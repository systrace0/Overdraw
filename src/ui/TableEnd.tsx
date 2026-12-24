import type { Payout } from "../engine/actions";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";

/** Replaces the controls once a table is over. The last hand stays visible above it. */
export function TableEnd() {
  const { game, view, isPlaying, act, startNewRun } = useGameStore();
  const { phase, tableNumber, score, targetScore } = game;
  return (
    <div className="controls">
      <h2>{TITLES[phase as keyof typeof TITLES]}</h2>
      <p>
        {phase === "runLost" && `You reached table ${tableNumber} of ${TABLE_COUNT}. `}
        {phase === "runWon" && `You cleared all ${TABLE_COUNT} tables. `}
        {score} of {targetScore} points
      </p>
      {view.payout && <p>{describePayout(view.payout)}</p>}
      {phase === "tableCleared" ? (
        <button type="button" disabled={isPlaying} onClick={() => act({ type: "enterShop" })}>
          Go to the shop
        </button>
      ) : (
        <button type="button" onClick={startNewRun}>
          New run
        </button>
      )}
    </div>
  );
}

const TITLES = {
  tableCleared: "Table cleared",
  runWon: "You win the run",
  runLost: "The house wins",
};

function describePayout({ table, unusedHands }: Payout): string {
  return unusedHands > 0
    ? `Payout: $${table} + $${unusedHands} for unused hands`
    : `Payout: $${table}`;
}
