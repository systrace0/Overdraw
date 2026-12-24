import { Euler, Quaternion, Vector3 } from "three";
import { getEye, getHandTurn } from "./seatView";
import { polar, SEAT_ANGLES } from "./tableShape";

/** Size of a card on the table, in world units. */
export const CARD_SIZE = { width: 0.36, height: 0.51, depth: 0.006 };

export interface Pose {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  readonly scale: number;
}

/** Where the dealer's deck stands: next to the dealer, seen from the players on the right. */
export const DEALER_DECK: readonly [number, number, number] = [1.15, 0, -0.32];
const PILE_HEIGHT = 0.16;

export const HELD_SCALE = 0.52;
/** Seen flat from the seat, a card needs more size to stay readable. */
const DEALER_SCALE = 1.25;
/** Farther apart, a large hand would reach behind the buttons. */
const MAX_HAND_WIDTH = 0.42;

/** The player's own deck lies on the felt to the left of their seat. */
export function getOwnDeckPosition(seat: number): [number, number, number] {
  return polar((SEAT_ANGLES[seat] ?? 0) - 0.36, 1.72);
}

/** Face down on top of a deck. */
export function getDeckPose([x, y, z]: readonly [number, number, number], turn: number): Pose {
  return {
    position: new Vector3(x, y + PILE_HEIGHT, z),
    rotation: lying(turn, true),
    scale: 1,
  };
}

/** The dealer's cards lie on the felt, turned to the player and each a little askew. */
export function getDealerPose(seat: number, index: number, count: number, faceDown: boolean): Pose {
  const angle = SEAT_ANGLES[seat] ?? 0;
  const step = Math.min(0.48, 2.3 / count);
  return {
    position: new Vector3(
      (index - (count - 1) / 2) * step,
      0.008 + index * 0.004,
      0.26 + 0.02 * Math.sin(index * 5),
    ).applyAxisAngle(UP, angle),
    rotation: lying(angle + 0.05 * Math.sin(index * 3 + 1), faceDown),
    scale: DEALER_SCALE,
  };
}

/** Distance between two cards in the player's hand. */
export function getHeldStep(count: number): number {
  return Math.min(0.145, MAX_HAND_WIDTH / count);
}

/** The player's cards float in front of their seat, fanned out as if somebody held them. */
export function getHeldPose(seat: number, index: number, count: number, time: number): Pose {
  const angle = SEAT_ANGLES[seat] ?? 0;
  const offset = index - (count - 1) / 2;
  // Slow waves of different length, so that the movement never looks like a loop.
  const drift = 0.006 * Math.sin(time * 1.1 + index * 0.5);
  const lean = 0.018 * Math.sin(time * 0.7 + index * 0.4);
  const nod = 0.02 * Math.sin(time * 0.9 + 1);

  // All cards share one tilted plane, and each lies in front of the one before it.
  const plane = new Quaternion()
    .setFromAxisAngle(UP, angle)
    .multiply(new Quaternion().setFromAxisAngle(RIGHT, -0.5 + nod));
  const position = new Vector3(
    offset * getHeldStep(count),
    drift - Math.abs(offset) ** 1.5 * 0.012,
    index * 0.008,
  )
    .applyQuaternion(plane)
    .add(new Vector3(0, 0.97, 2.92).applyAxisAngle(UP, angle));
  const rotation = plane
    .clone()
    .multiply(new Quaternion().setFromAxisAngle(FORWARD, -offset * 0.075 + lean));
  // The hand turns around the eyes of the player, like a real one would with the body.
  const eye = getEye(seat);
  const turn = getHandTurn(seat);
  position.sub(eye).applyQuaternion(turn).add(eye);
  return { position, rotation: rotation.premultiply(turn), scale: HELD_SCALE };
}

const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);
const FORWARD = new Vector3(0, 0, 1);

/** Flat on the table, with the upper edge toward the dealer. */
function lying(turn: number, faceDown: boolean): Quaternion {
  const flat = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, turn));
  if (!faceDown) return flat;
  return flat.multiply(new Quaternion().setFromAxisAngle(UP, Math.PI));
}
