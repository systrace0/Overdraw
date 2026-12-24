import { useState } from "react";
import { drawSmallCard } from "../art/cardArt";
import { getActionError, type ActionError } from "../engine/actions";
import { sortCards, SUITS } from "../engine/cards";
import { getTableRule } from "../engine/rules";
import { MIN_DECK_SIZE, REMOVAL_PRICE } from "../engine/shop";
import { getTargetScore } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import { Cash } from "./Cash";
import { formatCard, formatCash, formatMissingCash } from "./format";
import { JokerOffers, Respin } from "./JokerOffers";
import { PixelImage } from "./PixelImage";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";

const REMOVAL_ERRORS: Partial<Record<ActionError, string>> = {
  removalAlreadyUsed: "Du hast bei diesem Besuch schon eine Karte entfernt.",
  deckTooSmall: `Dein Deck braucht mindestens ${MIN_DECK_SIZE} Karten.`,
};

export function Shop() {
  const { game, isPlaying, act } = useGameStore();
  const nextTable = game.tableNumber + 1;
  return (
    <>
      <section className="shop" aria-labelledby="shop-title">
        <div className="shop-head">
          <h2 id="shop-title">
            <PixelText look="neon">Shop</PixelText>
          </h2>
          <Cash amount={game.cash} />
        </div>
        <JokerOffers />
        <Respin />
        <CardRemoval />
      </section>

      <div className="controls">
        <NextTable number={nextTable} />
        <Plate disabled={isPlaying} onClick={() => act({ type: "leaveShop" })}>
          <PixelText look="action">
            {`Weiter zu Tisch ${nextTable} (Ziel: ${getTargetScore(nextTable)})`}
          </PixelText>
        </Plate>
      </div>
    </>
  );
}

function NextTable({ number }: { number: number }) {
  const { game } = useGameStore();
  const rule = getTableRule(game, number);
  if (!rule) return null;
  return (
    <p className="next-table">
      <PixelText>{`Tischregel ${rule.name}: ${rule.description}`}</PixelText>
    </p>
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
    <div className="deck">
      <h3>
        <PixelText look="label">{`Dein Deck: ${cards.length} Karten`}</PixelText>
      </h3>
      <div className="deck-body">
        <div className="deck-cards">
          {SUITS.map((suit) => (
            <div key={suit} className="deck-row">
              {cards
                .filter((card) => card.suit === suit)
                .map((card) => {
                  const picture = (
                    <PixelImage
                      id={`small ${card.rank} ${suit}`}
                      draw={() => drawSmallCard(card)}
                    />
                  );
                  return error ? (
                    <span key={card.id} role="img" aria-label={formatCard(card)}>
                      {picture}
                    </span>
                  ) : (
                    <button
                      key={card.id}
                      type="button"
                      className="small-card"
                      aria-label={`${formatCard(card)} auswählen`}
                      aria-pressed={card.id === chosenId}
                      onClick={() => setChosenId(card.id)}
                    >
                      {picture}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
        <div className="removal" role="status">
          {!error && (
            <Plate
              disabled={isPlaying || !chosen}
              onClick={() => chosen && act({ type: "removeCard", cardId: chosen.id })}
            >
              <PixelText look="label">
                {chosen
                  ? `${formatCard(chosen)} für ${formatCash(REMOVAL_PRICE)} entfernen`
                  : "Wähle eine Karte zum Entfernen"}
              </PixelText>
            </Plate>
          )}
          <PixelText look="dim">{hint}</PixelText>
        </div>
      </div>
    </div>
  );
}
