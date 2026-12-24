import { getActionError, type ActionError } from "../engine/actions";
import { JOKERS, type JokerId } from "../engine/content/jokers";
import { getBuyError, MAX_JOKERS, RESPIN_PRICE } from "../engine/shop";
import { useGameStore } from "../store/gameStore";
import { formatCash, formatMissingCash } from "./format";

const RESPIN_ERRORS: Partial<Record<ActionError, string>> = {
  respinAlreadyUsed: "Du hast bei diesem Besuch schon neue Joker geholt.",
  noNewJokers: "Es gibt keine anderen Joker mehr für dich.",
};

export function JokerOffers() {
  const { game, isPlaying, act } = useGameStore();
  const respinError = getActionError(game, "respin");
  const respinHint =
    respinError === "notEnoughCash"
      ? formatMissingCash(game.cash, RESPIN_PRICE)
      : respinError
        ? RESPIN_ERRORS[respinError]
        : "Füllt beide Plätze neu, möglichst mit anderen Jokern. Einmal pro Besuch.";

  return (
    <>
      {game.jokerOffers.length === 0 ? (
        <p>Du hast schon alle Joker.</p>
      ) : (
        <ul className="offers" aria-label="Joker im Angebot">
          {game.jokerOffers.map((id, i) =>
            id ? (
              <JokerOffer key={id} id={id} />
            ) : (
              <li key={`sold-${i}`} className="offer offer-sold">
                Gekauft
              </li>
            ),
          )}
        </ul>
      )}
      <div className="shop-row">
        <button
          type="button"
          disabled={isPlaying || respinError !== null}
          onClick={() => act({ type: "respin" })}
        >
          Neue Joker für {formatCash(RESPIN_PRICE)}
        </button>
        <span>{respinHint}</span>
      </div>
    </>
  );
}

function JokerOffer({ id }: { id: JokerId }) {
  const { game, isPlaying, act } = useGameStore();
  const { name, description, price } = JOKERS[id];
  const error = getBuyError(game, id);
  return (
    <li className="offer">
      <strong>{name}</strong>
      <p>{description}</p>
      <button
        type="button"
        disabled={isPlaying || error !== null}
        aria-label={`${name} für ${formatCash(price)} kaufen`}
        onClick={() => act({ type: "buyJoker", jokerId: id })}
      >
        Für {formatCash(price)} kaufen
      </button>
      {error === "notEnoughCash" && <span>{formatMissingCash(game.cash, price)}</span>}
      {error === "jokerSlotsFull" && <span>Du kannst höchstens {MAX_JOKERS} Joker haben.</span>}
    </li>
  );
}
