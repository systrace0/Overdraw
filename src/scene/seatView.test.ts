import { Quaternion } from "three";
import { afterEach, expect, test } from "vitest";
import { getHandTurn, seatView, lookToward } from "./seatView";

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

test("looks to the side only for a pointer at the edge, away from the interface", () => {
  const atEdge = Math.abs(lookToward(1, 0.42, true).turn);
  expect(atEdge).toBeCloseTo(0.3);
  expect(Math.abs(lookToward(0.75, 0.42, true).turn)).toBeLessThan(atEdge / 5);
  // On a button, and on the table right next to it.
  expect(Math.abs(lookToward(1, 0.42, false).turn)).toBeLessThan(atEdge / 4);
  expect(Math.abs(lookToward(1, 0.9, true).turn)).toBeLessThan(atEdge / 4);
});
