import { useGameStore } from "../store/gameStore";

export function TableEnd() {
  const { game, startNewTable } = useGameStore();
  return (
    <div className="controls">
      <h2>{game.phase === "tableCleared" ? "Table cleared" : "The house wins"}</h2>
      <p>
        {game.score} of {game.targetScore} points
      </p>
      <button type="button" onClick={startNewTable}>
        New table
      </button>
    </div>
  );
}
