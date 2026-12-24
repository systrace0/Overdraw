import type { JokerId } from "../engine/content/jokers";
import { drawPattern } from "./cardArt";
import { dither } from "./dither";
import { drawPixelText, getContext } from "./pixelText";

const WIDTH = 42;
const HEIGHT = 58;
const GOLD = "#f2bd5c";
const BONE = "#ecdcb8";
const RED = "#c2332a";

interface JokerArt {
  readonly color: string;
  draw(context: CanvasRenderingContext2D): void;
}

const ART: Record<JokerId, JokerArt> = {
  safetyNet: {
    color: "#23383a",
    draw(context) {
      drawFallingCard(context, 16, 9);
      context.fillStyle = BONE;
      for (let y = 0; y < 18; y++) {
        const inset = Math.round((y * y) / 28);
        for (let x = inset; x < 32 - inset; x++) {
          const isRope = (x + y) % 6 === 0 || (x - y + 36) % 6 === 0 || y === 0;
          if (isRope) context.fillRect(5 + x, 30 + y, 1, 1);
        }
      }
      context.fillRect(4, 29, 34, 2);
    },
  },
  luckySeven: {
    color: "#7d1f1a",
    draw(context) {
      const style = { size: 50, color: GOLD, shadow: "#2f0806", depth: 3, slant: 0.1 };
      context.drawImage(drawPixelText("7", style), 5, 0);
    },
  },
  fullGrip: {
    color: "#4a2d17",
    draw(context) {
      for (let i = -2; i <= 2; i++) {
        context.save();
        context.translate(21, 50);
        context.rotate(i * 0.3);
        context.fillStyle = "#1c110c";
        context.fillRect(-7, -36, 14, 21);
        context.fillStyle = BONE;
        context.fillRect(-6, -35, 12, 19);
        context.fillStyle = i % 2 === 0 ? RED : "#231612";
        context.fillRect(-4, -33, 4, 4);
        context.restore();
      }
    },
  },
  hotStreak: {
    color: "#31170f",
    draw(context) {
      drawPattern(context, FLAME, "#d8481f", 7, 7, 2);
      drawPattern(context, FLAME_CORE, GOLD, 13, 27, 2);
    },
  },
  highRoller: {
    color: "#3b3f22",
    draw(context) {
      context.drawImage(drawPixelText("×3", { size: 19, color: GOLD }), 10, 4);
      drawPattern(context, DICE, BONE, 9, 27, 2);
      drawPattern(context, DICE_SIDE, "#a8956c", 27, 25, 2);
      drawPattern(context, DICE_DOTS, RED, 9, 27, 2);
    },
  },
};

const FLAME = [
  ".......#......",
  "......##......",
  ".....###..#...",
  "....####..#...",
  "...#####.##...",
  "...########.#.",
  "..#########.#.",
  ".#############",
  ".#############",
  "##############",
  "##############",
  "##############",
  "##############",
  ".############.",
  ".############.",
  "..##########..",
  "....######....",
];
const FLAME_CORE = [
  "...#....",
  "..##....",
  "..###.#.",
  ".######.",
  "########",
  "########",
  ".######.",
];
const DICE = Array.from({ length: 11 }, () => "#########");
const DICE_SIDE = [
  "..#",
  ".##",
  "###",
  "###",
  "###",
  "###",
  "###",
  "###",
  "###",
  "###",
  "##.",
  "#..",
];
const DICE_DOTS = [
  ".........",
  ".##...##.",
  ".##...##.",
  ".........",
  "...##....",
  "...##....",
  ".........",
  ".........",
  ".##...##.",
  ".##...##.",
];

/** The picture of a joker: no text except numbers, so that it works in every language. */
export function drawJoker(id: JokerId): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = getContext(canvas);
  const { color, draw } = ART[id];
  context.fillStyle = "#140b07";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = color;
  context.fillRect(1, 1, WIDTH - 2, HEIGHT - 2);
  draw(context);
  context.strokeStyle = "#b48c55";
  context.strokeRect(2.5, 2.5, WIDTH - 5, HEIGHT - 5);
  const image = context.getImageData(0, 0, WIDTH, HEIGHT);
  dither(image, (x, y) => 1.12 - 0.4 * ((x + y) / (WIDTH + HEIGHT)));
  context.putImageData(image, 0, 0);
  return canvas;
}

function drawFallingCard(context: CanvasRenderingContext2D, x: number, y: number) {
  context.save();
  context.translate(x + 5, y + 8);
  context.rotate(0.35);
  context.fillStyle = BONE;
  context.fillRect(-6, -8, 12, 17);
  context.fillStyle = RED;
  context.fillRect(-3, -4, 6, 6);
  context.restore();
}
