import { drawPattern } from "./cardArt";
import { getContext } from "./pixelText";

function createPicture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: getContext(canvas) };
}

/** A stack of coins, seen a little from above. */
export function drawCoins(count: number): HTMLCanvasElement {
  const { canvas, context } = createPicture(18, 24);
  const top = [
    "...########...",
    ".############.",
    "##############",
    ".############.",
    "...########...",
  ];
  for (let i = 0; i < count; i++) {
    const y = 18 - i * 2;
    const x = 2 + (i % 3 === 1 ? 1 : 0);
    drawPattern(context, top, "#3a2108", x, y + 1, 1);
    drawPattern(context, top, i === count - 1 ? "#f0b94f" : "#a87429", x, y, 1);
  }
  return canvas;
}

/** One hand that is left to play, as a face-down card. A played one leaves only its outline. */
export function drawHandToken(isLeft: boolean): HTMLCanvasElement {
  const { canvas, context } = createPicture(11, 15);
  context.fillStyle = isLeft ? "#d9c199" : "#5a3d2b";
  context.fillRect(0, 0, 11, 15);
  context.fillStyle = isLeft ? "#7a2521" : "#1a0e0a";
  context.fillRect(1, 1, 9, 13);
  if (isLeft)
    drawPattern(context, ["..#..", ".###.", "#####", ".###.", "..#.."], "#d9a95c", 3, 5, 1);
  return canvas;
}

/** One swap that is left, as a chip with two arrows. */
export function drawSwapToken(isLeft: boolean): HTMLCanvasElement {
  const { canvas, context } = createPicture(15, 15);
  const disc = [5, 9, 11, 13, 13, 15, 15, 15, 15, 15, 13, 13, 11, 9, 5].map((width) =>
    "#".repeat(width).padStart((15 + width) / 2, "."),
  );
  drawPattern(context, disc, isLeft ? "#7f8840" : "#33291c", 0, 0, 1);
  const arrows = [
    "......#..",
    "########.",
    "......#..",
    ".........",
    "..#......",
    ".########",
    "..#......",
  ];
  drawPattern(context, arrows, isLeft ? "#f0e2bd" : "#1a120c", 3, 4, 1);
  return canvas;
}
