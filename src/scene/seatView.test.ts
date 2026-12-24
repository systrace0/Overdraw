import { Quaternion } from "three";
import { afterEach, expect, test } from "vitest";
import { getHandTurn, seatView } from "./seatView";

const REST = new Quaternion();

/** How far the hand has turned when the player looks `turn` to the side. */
function getAngle(turn: number): number {
  seatView.turn = turn;
  return getHandTurn(1).angleTo(REST);
}

afterEach(() => {
  seatView.turn = 0;
});

test("the hand follows a small turn almost fully", () => {
  expect(getAngle(0.05) / 0.05).toBeGreaterThan(0.9);
  expect(getAngle(-0.05)).toBeCloseTo(getAngle(0.05));
});

test("the hand stays behind when the player looks away", () => {
  expect(getAngle(0.3)).toBeLessThan(0.15);
  expect(getAngle(0.3) - getAngle(0.25)).toBeLessThan(0.01);
});
