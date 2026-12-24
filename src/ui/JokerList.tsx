import { drawJoker } from "../art/jokerArt";
import { JOKERS } from "../engine/content/jokers";
import { useGameStore } from "../store/gameStore";
import { formatEffect } from "./format";
import { PixelImage } from "./PixelImage";
import { PixelText } from "./PixelText";

/** All owned jokers. At the table, those that did something in this hand are highlighted. */
export function JokerList() {
  const { game, view } = useGameStore();
  if (game.jokers.length === 0) return null;
  const triggers = game.phase === "shop" ? [] : view.jokerTriggers;

  return (
    <aside className="jokers" aria-label="Deine Joker">
      <ul>
        {game.jokers.map((id) => {
          const trigger = triggers.find(({ jokerId }) => jokerId === id);
          return (
            // Focusable, so that the keyboard can open the description as well.
            <li key={id} className={trigger ? "joker joker-triggered" : "joker"} tabIndex={0}>
              {trigger && (
                <span className="joker-effect">
                  <PixelText look="effect">{formatEffect(trigger.effect)}</PixelText>
                </span>
              )}
              <PixelImage id={`joker ${id}`} draw={() => drawJoker(id)} />
              <strong className="joker-name">
                <PixelText>{JOKERS[id].name}</PixelText>
              </strong>
              <span className="joker-note">
                <PixelText>{JOKERS[id].description}</PixelText>
              </span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
