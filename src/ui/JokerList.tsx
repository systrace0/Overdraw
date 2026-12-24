import { JOKERS } from "../engine/content/jokers";
import { MAX_JOKERS } from "../engine/shop";
import { useGameStore } from "../store/gameStore";
import { formatEffect } from "./format";

/** All owned jokers. At the table, those that did something in this hand are highlighted. */
export function JokerList() {
  const { game, view } = useGameStore();
  if (game.jokers.length === 0) return null;
  const triggers = game.phase === "shop" ? [] : view.jokerTriggers;

  return (
    <aside className="jokers" aria-labelledby="jokers-title">
      <h2 id="jokers-title">
        Deine Joker ({game.jokers.length}/{MAX_JOKERS})
      </h2>
      <ul>
        {game.jokers.map((id) => {
          const { name, description } = JOKERS[id];
          const trigger = triggers.find(({ jokerId }) => jokerId === id);
          return (
            <li key={id} className={trigger ? "joker joker-triggered" : "joker"}>
              <strong>{name}</strong>
              {trigger && <span className="joker-effect">{formatEffect(trigger.effect)}</span>}
              <p>{description}</p>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
