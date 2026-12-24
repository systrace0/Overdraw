import { useState } from "react";
import { getActionError, MIN_DECK_SIZE, REMOVAL_PRICE, type ActionError } from "../engine/actions";
import { sortCards, SUITS } from "../engine/cards";
import { getTargetScore } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { CardView } from "./CardView";

const REMOVAL_ERRORS: Partial<Record<ActionError, string>> = {
  removalAlreadyUsed: "You already removed a card on this visit.",
  deckTooSmall: `Your deck cannot go below ${MIN_DECK_SIZE} cards.`,
  notEnoughCash: `Removing a card costs $${REMOVAL_PRICE}. You do not have enough cash.`,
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
            ? (REMOVAL_ERRORS[error] ?? "You cannot remove a card now.")
            : `Remove one card from your deck for $${REMOVAL_PRICE}. This cannot be undone.`}
        </p>
        <h3>Your deck: {cards.length} cards</h3>
        {SUITS.map((suit) => (
          <div key={suit} className="deck-row">
            {cards
              .filter((card) => card.suit === suit)
              .map((card) => (
                <CardView
                  key={card.id}
                  card={card}
                  onPick={error ? undefined : setChosenId}
                  pickLabel="Choose"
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
              ? `Remove ${chosen.rank} of ${chosen.suit} for $${REMOVAL_PRICE}`
              : "Choose a card to remove"}
          </button>
        )}
        <button type="button" disabled={isPlaying} onClick={() => act({ type: "leaveShop" })}>
          Go to table {nextTable} (target {getTargetScore(nextTable)})
        </button>
      </div>
    </>
  );
}
