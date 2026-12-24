import type { Payout } from "../engine/actions";
import { TABLE_COUNT, type Phase } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { formatCash } from "./format";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";

/** Replaces the controls once a table is over. The last hand stays visible above it. */
export function TableEnd() {
  const { game, view, isPlaying, act, startNewRun } = useGameStore();
  const { phase, tableNumber, score, targetScore } = game;
  return (
    <div className="controls table-end">
      <h2>
        <PixelText look="title">{TITLES[phase as keyof typeof TITLES]}</PixelText>
      </h2>
      <PixelText>
        {describeEnd(phase, tableNumber) + `${score} von ${targetScore} Punkten`}
      </PixelText>
      {view.payout && <PixelText look="effect">{describePayout(view.payout)}</PixelText>}
      {phase === "tableCleared" ? (
        <Plate disabled={isPlaying} onClick={() => act({ type: "enterShop" })}>
          <PixelText look="action">Zum Shop</PixelText>
        </Plate>
      ) : (
        <Plate onClick={startNewRun}>
          <PixelText look="action">Neuer Run</PixelText>
        </Plate>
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

function describeEnd(phase: Phase, tableNumber: number): string {
  if (phase === "runLost") return `Du bist bis Tisch ${tableNumber} von ${TABLE_COUNT} gekommen. `;
  if (phase === "runWon") return `Du hast alle ${TABLE_COUNT} Tische geschafft. `;
  return "";
}
