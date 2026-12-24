import { drawJoker } from "../art/jokerArt";
import { getActionError, type ActionError } from "../engine/actions";
import { JOKERS, type JokerId } from "../engine/content/jokers";
import { getBuyError, MAX_JOKERS, RESPIN_PRICE } from "../engine/shop";
import { useGameStore } from "../store/gameStore";
import { formatCash, formatMissingCash } from "./format";
import { PixelImage } from "./PixelImage";
import { PixelText } from "./PixelText";
import { Plate } from "./Plate";

const RESPIN_ERRORS: Partial<Record<ActionError, string>> = {
  respinAlreadyUsed: "Du hast bei diesem Besuch schon neue Joker geholt.",
  noNewJokers: "Es gibt keine anderen Joker mehr für dich.",
};

/** The jokers for sale, on a shelf. */
export function JokerOffers() {
  const { game } = useGameStore();
  if (game.jokerOffers.length === 0) return <PixelText>Du hast schon alle Joker.</PixelText>;
  return (
    <ul className="offers" aria-label="Joker im Angebot">
      {game.jokerOffers.map((id, i) =>
        id ? (
          <JokerOffer key={id} id={id} />
        ) : (
          <li key={`sold-${i}`} className="offer offer-sold">
            <PixelText look="dim">Gekauft</PixelText>
          </li>
        ),
      )}
    </ul>
  );
}

export function Respin() {
  const { game, isPlaying, act } = useGameStore();
  const error = getActionError(game, "respin");
  let hint = "Füllt beide Plätze neu, möglichst mit anderen Jokern. Einmal pro Besuch.";
  if (error) hint = RESPIN_ERRORS[error] ?? formatMissingCash(game.cash, RESPIN_PRICE);
  return (
    <div className="service">
      <Plate disabled={isPlaying || error !== null} onClick={() => act({ type: "respin" })}>
        <PixelText look="label">{`Neue Joker für ${formatCash(RESPIN_PRICE)}`}</PixelText>
      </Plate>
      <PixelText look="dim">{hint}</PixelText>
    </div>
  );
}

function JokerOffer({ id }: { id: JokerId }) {
  const { game, isPlaying, act } = useGameStore();
  const { name, description, price } = JOKERS[id];
  const error = getBuyError(game, id);
  return (
    <li className="offer">
      <PixelImage id={`joker ${id}`} draw={() => drawJoker(id)} />
      <div className="offer-text">
        <strong>
          <PixelText look="label">{name}</PixelText>
        </strong>
        <PixelText>{description}</PixelText>
        <Plate
          label={`${name} für ${formatCash(price)} kaufen`}
          disabled={isPlaying || error !== null}
          onClick={() => act({ type: "buyJoker", jokerId: id })}
        >
          <PixelText look="label">{formatCash(price)}</PixelText>
        </Plate>
        {error === "notEnoughCash" && (
          <PixelText look="dim">{formatMissingCash(game.cash, price)}</PixelText>
        )}
        {error === "jokerSlotsFull" && (
          <PixelText look="dim">{`Du kannst höchstens ${MAX_JOKERS} Joker haben.`}</PixelText>
        )}
      </div>
    </li>
  );
}
