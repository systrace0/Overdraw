import { useState } from "react";
import { getActionError, type ActionError } from "../engine/actions";
import { sortCards, SUITS } from "../engine/cards";
import { getTableRule } from "../engine/rules";
import { MIN_DECK_SIZE, REMOVAL_PRICE } from "../engine/shop";
import { getTargetScore } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { CardView } from "./CardView";
import { formatCard, formatCash, formatMissingCash } from "./format";
import { JokerOffers } from "./JokerOffers";

const REMOVAL_ERRORS: Partial<Record<ActionError, string>> = {
  removalAlreadyUsed: "Du hast bei diesem Besuch schon eine Karte entfernt.",
  deckTooSmall: `Dein Deck braucht mindestens ${MIN_DECK_SIZE} Karten.`,
};

export function Shop() {
  const { game, isPlaying, act } = useGameStore();
  const nextTable = game.tableNumber + 1;
  const nextRule = getTableRule(game, nextTable);

  return (
    <>
      <section className="shop" aria-labelledby="shop-title">
        <div className="shop-head">
          <h2 id="shop-title">Shop</h2>
          <p>
            Du hast <strong data-testid="cash">{formatCash(game.cash)}</strong>
          </p>
        </div>
        <p className="next-table">
          Als Nächstes: Tisch {nextTable}, Ziel {getTargetScore(nextTable)}.
          {nextRule && (
            <>
              {" "}
              <strong>Tischregel {nextRule.name}:</strong> {nextRule.description}
            </>
          )}
        </p>
        <JokerOffers />
        <CardRemoval />
      </section>

      <div className="controls">
        <button type="button" disabled={isPlaying} onClick={() => act({ type: "leaveShop" })}>
          Weiter zu Tisch {nextTable} (Ziel: {getTargetScore(nextTable)})
        </button>
      </div>
    </>
  );
}

function CardRemoval() {
  const { game, isPlaying, act } = useGameStore();
  const [chosenId, setChosenId] = useState<string | null>(null);

  const cards = sortCards(game.ownedCards);
  const chosen = cards.find(({ id }) => id === chosenId);
  const error = getActionError(game, "removeCard");
  let hint = `Entferne eine Karte für ${formatCash(REMOVAL_PRICE)}. Das ist endgültig.`;
  if (error) hint = REMOVAL_ERRORS[error] ?? "Du kannst gerade keine Karte entfernen.";
  if (error === "notEnoughCash") {
    hint = `Eine Karte zu entfernen kostet ${formatCash(REMOVAL_PRICE)}. ${formatMissingCash(game.cash, REMOVAL_PRICE)}`;
  }

  return (
    <>
      <h3>Dein Deck: {cards.length} Karten</h3>
      <div className="shop-row">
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
        <span role="status">{hint}</span>
      </div>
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
    </>
  );
}
