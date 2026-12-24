import { Path, Shape } from "three";

/** The top of the felt is at y = 0. The dealer is at -z, and the players sit along the curve at +z. */
export const FELT_RADIUS = 2.3;
/** How far the straight side lies behind the center of the curve. */
export const FELT_BACK = 0.75;
const RIM_WIDTH = 0.26;

/** Draws the half-round outline. Shape y becomes -z once the shape lies on the table. */
function drawOutline<T extends Path>(path: T, grow: number): T {
  const radius = FELT_RADIUS + grow;
  const back = FELT_BACK + grow;
  const corner = 0.25 + grow;
  path.moveTo(radius, 0);
  path.lineTo(radius, back - corner);
  path.absarc(radius - corner, back - corner, corner, 0, Math.PI / 2, false);
  path.lineTo(-radius + corner, back);
  path.absarc(-radius + corner, back - corner, corner, Math.PI / 2, Math.PI, false);
  path.lineTo(-radius, 0);
  path.absarc(0, 0, radius, Math.PI, 2 * Math.PI, false);
  return path;
}

export function createFeltShape(): Shape {
  return drawOutline(new Shape(), 0.02);
}

export function createRimShape(): Shape {
  const shape = drawOutline(new Shape(), RIM_WIDTH);
  shape.holes.push(drawOutline(new Path(), 0));
  return shape;
}

const SEAT_STEP = Math.PI / 5;
/** Angles of the 4 seats along the curve, from left to right. 0 is straight across the dealer. */
export const SEAT_ANGLES = [-1.5, -0.5, 0.5, 1.5].map((step) => step * SEAT_STEP);

/** A point on the table, seen from the center of the curve. */
export function polar(angle: number, radius: number, y = 0): [number, number, number] {
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
}
