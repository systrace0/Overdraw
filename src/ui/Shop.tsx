import { useState } from "react";
import { getActionError, type ActionError } from "../engine/actions";
import { sortCards, SUITS } from "../engine/cards";
import { MIN_DECK_SIZE, REMOVAL_PRICE } from "../engine/shop";
import { getTargetScore } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { CardView } from "./CardView";
import { formatCard, formatCash } from "./format";

const REMOVAL_ERRORS: Partial<Record<ActionError, string>> = {
  removalAlreadyUsed: "Du hast bei diesem Besuch schon eine Karte entfernt.",
  deckTooSmall: `Dein Deck braucht mindestens ${MIN_DECK_SIZE} Karten.`,
  notEnoughCash: `Eine Karte zu entfernen kostet ${formatCash(REMOVAL_PRICE)}. So viel hast du nicht.`,
};

export function Shop() {
  const { game, isPlaying, act } = useGameStore();
  const [chosenId, setChosenId] = useState<string | null>(null);

  const cards = sortCards(game.ownedCards);
  const chosen = cards.find(({ id }) => id === chosenId);
  const error = getActionError(game, "removeCard");
  const nextTable = game.tableNumber + 1;

  return (
    <>
      <section className="shop" aria-labelledby="shop-title">
        <h2 id="shop-title">Shop</h2>
        <p role="status">
          {error
            ? (REMOVAL_ERRORS[error] ?? "Du kannst gerade keine Karte entfernen.")
            : `Entferne eine Karte für ${formatCash(REMOVAL_PRICE)} aus deinem Deck. Das ist endgültig.`}
        </p>
        <h3>Dein Deck: {cards.length} Karten</h3>
        {SUITS.map((suit) => (
          <div key={suit} className="deck-row">
            {cards
              .filter((card) => card.suit === suit)
              .map((card) => (
                <CardView
                  key={card.id}
                  card={card}
                  onPick={error ? undefined : setChosenId}
                  pickLabel="auswählen"
                  isPicked={card.id === chosenId}
                />
              ))}
          </div>
        ))}
      </section>

      <div className="controls">
        {!error && (
          <button
            type="button"
            disabled={isPlaying || !chosen}
            onClick={() => chosen && act({ type: "removeCard", cardId: chosen.id })}
          >
            {chosen
              ? `${formatCard(chosen)} für ${formatCash(REMOVAL_PRICE)} entfernen`
              : "Wähle eine Karte zum Entfernen"}
          </button>
        )}
        <button type="button" disabled={isPlaying} onClick={() => act({ type: "leaveShop" })}>
          Weiter zu Tisch {nextTable} (Ziel: {getTargetScore(nextTable)})
        </button>
      </div>
    </>
  );
}
