import { MathUtils, Quaternion, Vector3 } from "three";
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

/** In radians. Enough to see the other seats, but not to turn around. */
const MAX_TURN = 0.3;
const MAX_NOD = 0.08;
/** How much of that is left while the pointer is on the interface. */
const INTERFACE_SHARE = 0.2;

/** Where the player looks for a pointer position from 0 to 1. */
export function lookToward(x: number, y: number, isOnScene: boolean) {
  const calm = isOnScene ? getCalm(y) : INTERFACE_SHARE;
  return { turn: -MAX_TURN * ease(2 * x - 1) * calm, nod: -MAX_NOD * ease(2 * y - 1) * calm };
}

/** Hardly moves near the center, where the player clicks, and more toward the edges. */
function ease(value: number): number {
  return 0.2 * value + 0.8 * value ** 5;
}

/**
 * How much the view follows the pointer at a height from 0 to 1. The buttons are at the bottom and
 * the signs at the top, so the view turns fully only in between.
 */
function getCalm(height: number): number {
  const distance = Math.abs(height - 0.42);
  return MathUtils.lerp(1, INTERFACE_SHARE, MathUtils.smoothstep(distance, 0.15, 0.32));
}
