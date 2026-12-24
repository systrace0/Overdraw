import { getAllowedActions, type ActionType } from "../engine/actions";
import { useGameStore } from "../store/gameStore";

const TURN_BUTTONS = [
  { type: "hit", label: "Hit" },
  { type: "stand", label: "Stand" },
  { type: "doubleDown", label: "Double Down" },
] as const;

interface ControlsProps {
  isSwapping: boolean;
  onToggleSwap(): void;
}

export function Controls({ isSwapping, onToggleSwap }: ControlsProps) {
  const { game, isPlaying, act } = useGameStore();
  const allowed: readonly ActionType[] = isPlaying ? [] : getAllowedActions(game);
  const isBetweenHands = game.phase === "waitingForDeal";

  let prompt = isBetweenHands ? "Bereit für die nächste Hand?" : "Du bist dran";
  if (isPlaying) prompt = "…";
  if (isSwapping) prompt = "Welche Karte willst du tauschen?";

  return (
    <div className="controls">
      <p>{prompt}</p>
      {isBetweenHands ? (
        <button
          type="button"
          disabled={!allowed.includes("deal")}
          onClick={() => act({ type: "deal" })}
        >
          Deal
        </button>
      ) : (
        <>
          {TURN_BUTTONS.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              disabled={isSwapping || !allowed.includes(type)}
              onClick={() => act({ type })}
            >
              {label}
            </button>
          ))}
          <button type="button" disabled={!allowed.includes("swap")} onClick={onToggleSwap}>
            {isSwapping ? "Abbrechen" : `Swap (${game.swapsLeft})`}
          </button>
        </>
      )}
    </div>
  );
}
