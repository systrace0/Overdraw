import type { Card, Suit } from "../engine/cards";
import { drawRankPicture } from "./cardPictures";
import { dither } from "./dither";
import { drawPixelText, getContext } from "./pixelText";

export const CARD_WIDTH = 48;
export const CARD_HEIGHT = 68;

const PAPER = "#e8d8b6";
const BLACK = "#231612";
const RED = "#a8221c";
const BRASS = "#b48c55";
const ACCENT = "#c98a2b";

/** Suits as pixel art: `#` is filled. */
const SUITS: Record<Suit, readonly string[]> = {
  hearts: [
    "..###.....###..",
    ".#####...#####.",
    "#######.#######",
    "###############",
    "###############",
    "###############",
    ".#############.",
    "..###########..",
    "...#########...",
    "....#######....",
    ".....#####.....",
    "......###......",
    ".......#.......",
  ],
  diamonds: [
    ".......#.......",
    "......###......",
    ".....#####.....",
    "....#######....",
    "...#########...",
    "..###########..",
    ".#############.",
    "..###########..",
    "...#########...",
    "....#######....",
    ".....#####.....",
    "......###......",
    ".......#.......",
  ],
  spades: [
    ".......#.......",
    "......###......",
    ".....#####.....",
    "...#########...",
    "..###########..",
    ".#############.",
    "###############",
    "###############",
    "###############",
    ".#####.#.#####.",
    "..###..#..###..",
    "......###......",
    "....#######....",
  ],
  clubs: [
    ".....#####.....",
    "....#######....",
    "....#######....",
    "....#######....",
    ".....#####.....",
    "..####.#.####..",
    ".######.######.",
    "###############",
    "###############",
    ".#####.#.#####.",
    "..###..#..###..",
    "......###......",
    "....#######....",
  ],
};

/** Cards on the table are seen flat and from afar, so their rank fills most of the card. */
export type FaceLayout = "held" | "table";

export function drawCardFace({ rank, suit }: Card, layout: FaceLayout): HTMLCanvasElement {
  // No dither here, because the scene adds its own.
  const { canvas, context } = createCard(PAPER);
  const color = suit === "hearts" || suit === "diamonds" ? RED : BLACK;
  const isWide = rank === "10";
  if (layout === "held") {
    drawFrame(context, color);
    if (rank === "A") {
      drawPattern(context, SUITS[suit], color, 9, 33, 2);
      drawPattern(context, EYE, PAPER, 17, 43, 1);
      drawPattern(context, PUPIL, ACCENT, 22, 44, 1);
    } else {
      const colors = { ink: color, paper: PAPER, accent: ACCENT };
      drawRankPicture(context, rank, colors, 8, 29);
    }
    const text = drawPixelText(rank, { size: isWide ? 24 : 28, color, depth: 0 });
    context.drawImage(text, isWide ? 2 : 4, 0);
    drawPattern(context, SUITS[suit], color, 28, 6, 1);
  } else {
    const text = drawPixelText(rank, { size: 40, color, depth: 0 });
    const width = isWide ? 42 : text.width * 1.2;
    // Stretched, and twice with an offset, because thin strokes would disappear.
    for (const shift of [-1, 1]) {
      context.drawImage(text, (CARD_WIDTH - width) / 2 + shift, -13, width, 80);
    }
    drawPattern(context, SUITS[suit], color, 17, 53, 1);
  }
  return canvas;
}

const EYE = [
  "....######....",
  "..##########..",
  "##############",
  "##############",
  "..##########..",
  "....######....",
];
const PUPIL = [".##.", "####", "####", ".##."];

/** A thin double line with notched corners. */
function drawFrame(context: CanvasRenderingContext2D, color: string) {
  context.fillStyle = color;
  const right = CARD_WIDTH - 3;
  const bottom = CARD_HEIGHT - 3;
  context.fillRect(6, 2, right - 9, 1);
  context.fillRect(6, bottom, right - 9, 1);
  context.fillRect(2, 6, 1, bottom - 9);
  context.fillRect(right, 6, 1, bottom - 9);
  context.fillStyle = ACCENT;
  for (const x of [3, right - 2]) for (const y of [3, bottom - 2]) context.fillRect(x, y, 2, 2);
}

export function drawCardBack(): HTMLCanvasElement {
  const { canvas, context } = createCard("#4f1719");
  context.fillStyle = "#84302a";
  for (let y = 5; y < CARD_HEIGHT - 5; y += 2) {
    for (let x = 5; x < CARD_WIDTH - 5; x += 2) {
      if ((x + y) % 8 === 0 || (x - y + 80) % 8 === 0) context.fillRect(x, y, 2, 2);
    }
  }
  context.strokeStyle = BRASS;
  context.lineWidth = 2;
  context.strokeRect(4, 4, CARD_WIDTH - 8, CARD_HEIGHT - 8);
  // An eye that watches from the back.
  const eye = ["...######...", ".##########.", "####....####", "###......###", "####....####"];
  drawPattern(context, [...eye, ".##########.", "...######..."], BRASS, 12, 27, 2);
  drawPattern(context, [".##.", "####", "####", ".##."], "#1b0908", 20, 30, 2);
  return canvas;
}

function createCard(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = getContext(canvas);
  context.fillStyle = "#1c110c";
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.fillStyle = color;
  context.fillRect(1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2);
  return { canvas, context };
}

export function drawPattern(
  context: CanvasRenderingContext2D,
  rows: readonly string[],
  color: string,
  left: number,
  top: number,
  scale: number,
) {
  context.fillStyle = color;
  rows.forEach((row, y) =>
    [...row].forEach((pixel, x) => {
      if (pixel === "#") context.fillRect(left + x * scale, top + y * scale, scale, scale);
    }),
  );
}

/** A small card for lists. */
export function drawSmallCard({ rank, suit }: Card): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 21;
  canvas.height = 33;
  const context = getContext(canvas);
  context.fillStyle = "#1c110c";
  context.fillRect(0, 0, 21, 33);
  context.fillStyle = PAPER;
  context.fillRect(1, 1, 19, 31);
  const color = suit === "hearts" || suit === "diamonds" ? RED : BLACK;
  const text = drawPixelText(rank, { size: rank === "10" ? 16 : 18, color, depth: 0 });
  context.drawImage(text, Math.round((21 - text.width) / 2), -1);
  drawPattern(context, SUITS[suit], color, 3, 17, 1);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  dither(image, (x, y) => 1.1 - 0.3 * ((x + y) / 54));
  context.putImageData(image, 0, 0);
  return canvas;
}
