import { drawHandToken, drawSwapToken } from "../art/objects";
import { HANDS_PER_TABLE, SWAPS_PER_TABLE } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { Cash } from "./Cash";
import { PixelImage } from "./PixelImage";
import { PixelWords } from "./PixelText";

/** What the player has: an old counter for the score, and everything that gets used up. */
export function ScoreBoard() {
  const { game, view } = useGameStore();
  return (
    <aside className="score-board" aria-label="Dein Stand">
      <div className="counter">
        <span className="sr-only" data-testid="score">
          {view.score} / {game.targetScore}
        </span>
        <div className="counter-window">
          <PixelWords text={`${view.score}`} look="digits" />
        </div>
        <span className="pixel-text">
          <PixelWords text={`Ziel ${game.targetScore}`} look="label" />
        </span>
      </div>
      <Tokens
        label={`Übrige Hände: ${game.handsLeft}`}
        left={game.handsLeft}
        total={HANDS_PER_TABLE}
        name="hand"
        draw={drawHandToken}
      />
      <Tokens
        label={`Übrige Swaps: ${game.swapsLeft}`}
        left={game.swapsLeft}
        total={SWAPS_PER_TABLE}
        name="swap"
        draw={drawSwapToken}
      />
      <Cash amount={game.cash} />
    </aside>
  );
}

interface TokensProps {
  label: string;
  left: number;
  total: number;
  name: string;
  draw(isLeft: boolean): HTMLCanvasElement;
}

/** A row of objects that gets used up. */
function Tokens({ label, left, total, name, draw }: TokensProps) {
  return (
    <div className="tokens" title={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: total }, (_, i) => (
        <PixelImage key={i} id={`${name} ${i < left}`} draw={() => draw(i < left)} />
      ))}
    </div>
  );
}
