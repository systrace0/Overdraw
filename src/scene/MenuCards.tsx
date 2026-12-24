import { useState } from "react";
import { Euler, Quaternion, Vector3 } from "three";
import { createDealerCards, type Card } from "../engine/cards";
import { CardMesh } from "./CardMesh";
import { getDeckPose, type Pose } from "./cardPoses";
import { polar, SEAT_ANGLES } from "./tableShape";

interface Place {
  /** To the side, up and away from the player, seen from their seat. */
  readonly at: readonly [side: number, height: number, distance: number];
  readonly tilt: number;
  readonly scale: number;
}

/** Around the title and the button, which have to stay free. */
const PLACES: readonly Place[] = [
  { at: [-1.15, 1.05, 2.1], tilt: 0.3, scale: 1 },
  { at: [-0.72, 0.55, 2.3], tilt: -0.2, scale: 0.8 },
  { at: [-1.35, 1.6, 0.9], tilt: -0.35, scale: 0.9 },
  { at: [1.15, 1.0, 2.1], tilt: -0.25, scale: 1 },
  { at: [0.75, 0.5, 2.3], tilt: 0.22, scale: 0.8 },
  { at: [1.35, 1.6, 0.9], tilt: 0.4, scale: 0.9 },
];

/** Different cards on every visit. They float over the table behind the home screen. */
export function MenuCards({
  seat,
  from,
}: {
  seat: number;
  from: readonly [number, number, number];
}) {
  const [cards] = useState(() => pickCards(PLACES.length));
  const [start] = useState(() => getDeckPose(from, 0));
  return PLACES.map((place, i) => {
    const card = cards[i];
    return (
      card && (
        <CardMesh
          key={card.id}
          card={card}
          from={start}
          isFloating
          getPose={(time) => getPose(seat, place, i, time)}
        />
      )
    );
  });
}

function getPose(seat: number, { at, tilt, scale }: Place, index: number, time: number): Pose {
  const angle = SEAT_ANGLES[seat] ?? 0;
  const [side, height, distance] = at;
  const drift = 0.03 * Math.sin(time * 0.6 + index * 1.7);
  const lean = 0.05 * Math.sin(time * 0.4 + index * 2.3);
  const [x, y, z] = polar(angle, distance, height + drift);
  return {
    position: new Vector3(x + Math.cos(angle) * side, y, z - Math.sin(angle) * side),
    rotation: new Quaternion().setFromEuler(new Euler(-0.3, angle, tilt + lean, "YXZ")),
    scale,
  };
}

/** Only decoration, so it needs no seed. */
function pickCards(count: number): Card[] {
  const cards = createDealerCards();
  return Array.from({ length: count }, () => {
    const [card] = cards.splice(Math.floor(Math.random() * cards.length), 1);
    return card;
  }).filter((card) => card !== undefined);
}
