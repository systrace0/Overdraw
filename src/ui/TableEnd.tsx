import type { Payout } from "../engine/actions";
import { TABLE_COUNT } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { formatCash } from "./format";

/** Replaces the controls once a table is over. The last hand stays visible above it. */
export function TableEnd() {
  const { game, view, isPlaying, act, startNewRun } = useGameStore();
  const { phase, tableNumber, score, targetScore } = game;
  return (
    <div className="controls">
      <h2>{TITLES[phase as keyof typeof TITLES]}</h2>
      <p>
        {phase === "runLost" && `Du bist bis Tisch ${tableNumber} von ${TABLE_COUNT} gekommen. `}
        {phase === "runWon" && `Du hast alle ${TABLE_COUNT} Tische geschafft. `}
        {score} von {targetScore} Punkten
      </p>
      {view.payout && <p>{describePayout(view.payout)}</p>}
      {phase === "tableCleared" ? (
        <button type="button" disabled={isPlaying} onClick={() => act({ type: "enterShop" })}>
          Zum Shop
        </button>
      ) : (
        <button type="button" onClick={startNewRun}>
          Neuer Run
        </button>
      )}
    </div>
  );
}

const TITLES = {
  tableCleared: "Tisch geschafft",
  runWon: "Run gewonnen",
  runLost: "Das Haus gewinnt",
};

function describePayout({ table, unusedHands }: Payout): string {
  return unusedHands > 0
    ? `Auszahlung: ${formatCash(table)} + ${formatCash(unusedHands)} für ungenutzte Hände`
    : `Auszahlung: ${formatCash(table)}`;
}
