import { Quaternion, Vector3 } from "three";
import { polar, SEAT_ANGLES } from "./tableShape";

const EYE_DISTANCE = 3.95;
const EYE_HEIGHT = 1.75;
/** In radians. The hand follows the view this far and then stays behind. */
const HAND_TURN = 0.13;
const HAND_NOD = 0.05;

/** Where the player looks right now, in radians away from the table. Set by the camera. */
export const seatView = { turn: 0, nod: 0 };

export function getEye(seat: number): Vector3 {
  return new Vector3(...polar(SEAT_ANGLES[seat] ?? 0, EYE_DISTANCE, EYE_HEIGHT));
}

/** How far the player's hand has turned around their eyes to follow the view. */
export function getHandTurn(seat: number): Quaternion {
  const right = new Vector3(1, 0, 0).applyAxisAngle(UP, SEAT_ANGLES[seat] ?? 0);
  return new Quaternion()
    .setFromAxisAngle(UP, softLimit(seatView.turn, HAND_TURN))
    .multiply(new Quaternion().setFromAxisAngle(right, softLimit(seatView.nod, HAND_NOD)));
}

const UP = new Vector3(0, 1, 0);

/** Follows small values almost fully and comes to a gentle stop at the limit. */
function softLimit(value: number, limit: number): number {
  return limit * Math.tanh(value / limit);
}
