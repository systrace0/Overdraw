import type { Card } from "../engine/cards";
import { evaluateHand } from "../engine/hand";
import { CardView } from "./CardView";

interface HandViewProps {
  name: string;
  /** The accessible name of the whole hand. */
  label: string;
  /** Null stands for a face-down card. */
  cards: readonly (Card | null)[];
  /** Makes every card clickable. */
  onPick?: ((cardId: string) => void) | undefined;
}

export function HandView({ name, label, cards, onPick }: HandViewProps) {
  const visible = cards.filter((card) => card !== null);
  const { total, isSoft } = evaluateHand(visible);
  return (
    <div className="hand" role="group" aria-label={label}>
      <div className="cards">
        {cards.map((card, i) => (
          // The slot carries the deal animation, so that it does not restart in swap mode.
          <div key={card?.id ?? `hidden-${i}`} className="card-slot">
            <CardView card={card} onPick={onPick} />
          </div>
        ))}
      </div>
      <p className="total">
        {name}
        {visible.length > 0 && `: ${total}`}
        {isSoft && total < 21 && " (Ass als 11)"}
        {visible.length < cards.length && " + ?"}
      </p>
    </div>
  );
}
