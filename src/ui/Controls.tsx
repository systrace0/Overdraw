import { useRef } from "react";
import { flushSync } from "react-dom";
import { drawSmallCard } from "../art/cardArt";
import { getAllowedActions, type ActionType } from "../engine/actions";
import { useGameStore } from "../store/gameStore";
import { useSwapStore } from "../store/swapStore";
import { formatCard } from "./format";
import { PixelImage } from "./PixelImage";
import { PixelText, PixelWords } from "./PixelText";
import { Plate } from "./Plate";

const TURN_BUTTONS = [
  { type: "hit", label: "Hit" },
  { type: "stand", label: "Stand" },
  { type: "doubleDown", label: "Double Down" },
] as const;

export function Controls() {
  const { game, isPlaying, act } = useGameStore();
  const { isChoosing, toggle } = useSwapStore();
  const swapButton = useRef<HTMLButtonElement>(null);
  const allowed: readonly ActionType[] = isPlaying ? [] : getAllowedActions(game);
  const isBetweenHands = game.phase === "waitingForDeal";

  if (isChoosing) {
    const cancel = () => {
      // The focused button disappears, so the focus goes back to where it came from.
      flushSync(toggle);
      swapButton.current?.focus();
    };
    return <SwapChoice onCancel={cancel} />;
  }
  let prompt = isBetweenHands ? "Bereit für die nächste Hand?" : "Du bist dran";
  if (isPlaying) prompt = "…";

  return (
    <div className="controls">
      <PixelText look="dim">{prompt}</PixelText>
      {isBetweenHands ? (
        <Plate disabled={!allowed.includes("deal")} onClick={() => act({ type: "deal" })}>
          <PixelText look="action">Deal</PixelText>
        </Plate>
      ) : (
        <div className="actions">
          {TURN_BUTTONS.map(({ type, label }) => (
            <Plate key={type} disabled={!allowed.includes(type)} onClick={() => act({ type })}>
              <PixelText look="action">{label}</PixelText>
            </Plate>
          ))}
          <Plate
            ref={swapButton}
            label={`Swap (${game.swapsLeft})`}
            disabled={!allowed.includes("swap")}
            onClick={toggle}
          >
            <PixelWords text="Swap" look="action" />
          </Plate>
        </div>
      )}
    </div>
  );
}

/** A card can be chosen here or directly in the player's hand. */
function SwapChoice({ onCancel }: { onCancel(): void }) {
  const { view } = useGameStore();
  const { mark, swap } = useSwapStore();
  return (
    <div className="controls">
      <PixelText look="label">Welche Karte willst du tauschen?</PixelText>
      <div className="swap-cards">
        {view.playerCards.map((card, i) => (
          <Plate
            key={card.id}
            autoFocus={i === 0}
            label={`${formatCard(card)} tauschen`}
            onClick={() => swap(card.id)}
            onMark={(isMarked) => mark(isMarked ? card.id : null)}
          >
            <PixelImage id={`small ${card.rank} ${card.suit}`} draw={() => drawSmallCard(card)} />
          </Plate>
        ))}
      </div>
      <Plate onClick={onCancel}>
        <PixelText look="label">Abbrechen</PixelText>
      </Plate>
    </div>
  );
}
