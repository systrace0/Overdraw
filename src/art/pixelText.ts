import { dither } from "./dither";

export interface PixelTextStyle {
  /** Font size in picture pixels, which are larger than screen pixels. */
  readonly size: number;
  readonly color: string;
  readonly shadow?: string;
  /** How far the shadow reaches to the lower right. */
  readonly depth?: number;
  /** Sideways shift per pixel of height. */
  readonly slant?: number;
  /** For longer texts in small letters. */
  readonly isSmall?: boolean;
}

/** Placeholder until the owner has picked the pixel font. */
const FONT = '"Times New Roman", Tinos, "Liberation Serif", serif';
/** Has even strokes, so that small letters such as u and n stay different. */
const SMALL_FONT = 'Cambria, Caladea, "DejaVu Serif", serif';
/** Letters are either there or not. Smooth edges would look like a web page. */
const MIN_ALPHA = 100;
/** Thin strokes cover only a part of a pixel, so they need a lower limit. */
const MIN_ALPHA_SMALL = 95;

/** Draws one line of chunky letters with a hard shadow, as small as the text allows. */
export function drawPixelText(
  text: string,
  { size, color, shadow = "#0d0504", depth = 1, slant = 0, isSmall = false }: PixelTextStyle,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const context = getContext(canvas);
  const font = isSmall ? `${size}px ${SMALL_FONT}` : `bold ${size}px ${FONT}`;
  context.font = font;
  const lean = Math.ceil(size * slant);
  canvas.width = Math.ceil(context.measureText(text).width) + lean + depth + 2;
  canvas.height = Math.ceil(size * 1.2) + depth;

  // Changing the size of a canvas resets it.
  context.font = font;
  context.fillStyle = color;
  const baseline = Math.round(size * 0.92);
  context.setTransform(1, 0, -slant, 1, 1 + lean * 0.2, baseline);
  context.fillText(text, 0, 0);
  context.resetTransform();

  const minAlpha = isSmall ? MIN_ALPHA_SMALL : MIN_ALPHA;
  const letters = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < letters.data.length; i += 4) {
    letters.data[i] = (letters.data[i] ?? 0) > minAlpha ? 255 : 0;
  }
  // Darker toward the bottom, as if lit by the lamp.
  dither(letters, (_, y) => 1.08 - 0.3 * (y / canvas.height));
  context.putImageData(letters, 0, 0);
  addShadow(context, shadow, depth);
  return canvas;
}

function addShadow(context: CanvasRenderingContext2D, color: string, depth: number) {
  const { canvas } = context;
  const shadow = document.createElement("canvas");
  shadow.width = canvas.width;
  shadow.height = canvas.height;
  const shadowContext = getContext(shadow);
  shadowContext.drawImage(canvas, 0, 0);
  shadowContext.globalCompositeOperation = "source-in";
  shadowContext.fillStyle = color;
  shadowContext.fillRect(0, 0, shadow.width, shadow.height);
  context.globalCompositeOperation = "destination-over";
  for (let i = 1; i <= depth; i++) context.drawImage(shadow, i, i);
  context.globalCompositeOperation = "source-over";
}

export function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D is not available");
  return context;
}
