import { CanvasTexture, MathUtils, SRGBColorSpace } from "three";
import { FELT_BACK, FELT_RADIUS, SEAT_ANGLES } from "./tableShape";

/** Pixels per world unit. */
const SCALE = 400;
const MARGIN = 0.05;
const INK = "#cdb68c";

const WIDTH = 2 * (FELT_RADIUS + MARGIN);
const DEPTH = FELT_BACK + FELT_RADIUS + 2 * MARGIN;

/** Turns shape coordinates into texture coordinates. */
export function toFeltUv(x: number, y: number): [number, number] {
  return [x / WIDTH + 0.5, (y + FELT_RADIUS + MARGIN) / DEPTH];
}

/** Worn red felt with printed lettering and a circle for each seat. */
export function createFeltTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = DEPTH * SCALE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");

  context.fillStyle = "#6a2b24";
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawWear(context, canvas);

  // From here on, the origin is the center of the curve, and y points to the players.
  context.setTransform(SCALE, 0, 0, SCALE, canvas.width / 2, (FELT_BACK + MARGIN) * SCALE);
  context.strokeStyle = INK;
  context.fillStyle = INK;
  context.globalAlpha = 0.8;
  drawArc(context, 1.02, 0.02);
  drawCurvedText(context, "OVERDRAW", 1.24, 0.3, 0.14);
  drawCurvedText(context, "BLACKJACK PAYS DOUBLE MULT", 1.46, 0.115, 0.035);
  drawArc(context, 1.56, 0.012);
  for (const angle of SEAT_ANGLES) drawSeat(context, angle);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Light and dark patches, always the same ones. */
function drawWear(context: CanvasRenderingContext2D, { width, height }: HTMLCanvasElement) {
  MathUtils.seededRandom(7);
  const random = () => MathUtils.seededRandom();
  for (let i = 0; i < 260; i++) {
    const x = random() * width;
    const y = random() * height;
    const radius = 30 + random() * 150;
    const color = random() < 0.5 ? "24, 10, 8" : "176, 112, 80";
    const patch = context.createRadialGradient(x, y, 0, x, y, radius);
    patch.addColorStop(0, `rgba(${color}, 0.16)`);
    patch.addColorStop(1, `rgba(${color}, 0)`);
    context.fillStyle = patch;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
}

function drawArc(context: CanvasRenderingContext2D, radius: number, lineWidth: number) {
  context.lineWidth = lineWidth;
  context.beginPath();
  context.arc(0, 0, radius, 0.12 * Math.PI, 0.88 * Math.PI);
  context.stroke();
}

/** Text along the curve, upright for the players. */
function drawCurvedText(
  context: CanvasRenderingContext2D,
  text: string,
  radius: number,
  size: number,
  spacing: number,
) {
  // Canvas fonts cannot be smaller than a pixel, so draw them large and scale them down.
  const fontSize = 100;
  const scale = size / fontSize;
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const letters = [...text];
  const widths = letters.map((letter) => context.measureText(letter).width * scale + spacing);
  let position = -widths.reduce((sum, width) => sum + width, 0) / 2;
  letters.forEach((letter, i) => {
    const width = widths[i] ?? 0;
    const angle = (position + width / 2) / radius;
    position += width;
    context.save();
    context.rotate(-angle);
    context.translate(0, radius);
    context.scale(scale, scale);
    context.fillText(letter, 0, 0);
    context.restore();
  });
}

function drawSeat(context: CanvasRenderingContext2D, angle: number) {
  context.save();
  context.rotate(-angle);
  context.translate(0, 1.9);
  for (const [radius, lineWidth] of [
    [0.2, 0.02],
    [0.16, 0.008],
  ] as const) {
    context.lineWidth = lineWidth;
    context.beginPath();
    context.arc(0, 0, radius, 0, 2 * Math.PI);
    context.stroke();
  }
  context.restore();
}
