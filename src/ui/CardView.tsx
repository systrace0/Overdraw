import type { Card, Suit } from "../engine/cards";

const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

interface CardViewProps {
  /** Null stands for a face-down card. */
  card: Card | null;
  onPick?: ((cardId: string) => void) | undefined;
}

export function CardView({ card, onPick }: CardViewProps) {
  if (!card) {
    return <div className="card card-back" role="img" aria-label="Face-down card" />;
  }

  const { id, rank, suit } = card;
  const isRed = suit === "hearts" || suit === "diamonds";
  const className = `card ${isRed ? "card-red" : "card-black"}`;
  const label = `${rank} of ${suit}`;
  const face = (
    <>
      <span className="card-rank">{rank}</span>
      <span className="card-suit">{SUIT_SYMBOLS[suit]}</span>
    </>
  );

  return onPick ? (
    <button
      type="button"
      className={`${className} card-pickable`}
      aria-label={`Swap ${label}`}
      onClick={() => onPick(id)}
    >
      {face}
    </button>
  ) : (
    <div className={className} role="img" aria-label={label}>
      {face}
    </div>
  );
}
