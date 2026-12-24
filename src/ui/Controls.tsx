import { getAllowedActions, type ActionType } from "../engine/actions";
import { useGameStore } from "../store/gameStore";

const TURN_BUTTONS = [
  { type: "hit", label: "Hit" },
  { type: "stand", label: "Stand" },
  { type: "doubleDown", label: "Double down" },
] as const;

interface ControlsProps {
  isSwapping: boolean;
  onToggleSwap(): void;
}

export function Controls({ isSwapping, onToggleSwap }: ControlsProps) {
  const { game, isPlaying, act } = useGameStore();
  const allowed: readonly ActionType[] = isPlaying ? [] : getAllowedActions(game);
  const isBetweenHands = game.phase === "waitingForDeal";

  let prompt = isBetweenHands ? "Ready for the next hand?" : "Your turn";
  if (isPlaying) prompt = "…";
  if (isSwapping) prompt = "Pick a card to replace";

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
            {isSwapping ? "Cancel swap" : `Swap (${game.swapsLeft})`}
          </button>
        </>
      )}
    </div>
  );
}
