import type { Rank } from "../engine/cards";
import { getContext } from "./pixelText";

export const PICTURE_WIDTH = 32;
export const PICTURE_HEIGHT = 36;

export interface PictureColors {
  /** The color of the suit. */
  readonly ink: string;
  readonly paper: string;
  readonly accent: string;
}

type Shape = (context: CanvasRenderingContext2D) => void;
/** Adds a shape in one color on top of the others. */
type Paint = (color: string, shape: Shape) => void;
type Point = readonly [number, number];

/** One picture for each rank, with a motif that goes with the number. The ace shows its suit. */
const PICTURES: Record<Exclude<Rank, "A">, (paint: Paint, colors: PictureColors) => void> = {
  // Two crossed daggers.
  "2": (paint, { ink, accent }) => {
    for (const side of [-1, 1]) {
      const turned = (shape: Shape) => (context: CanvasRenderingContext2D) => {
        context.translate(16, 17);
        context.rotate(side * 0.6);
        shape(context);
      };
      paint(ink, turned(polygon([0, -19], [3, -13], [2, 6], [-2, 6], [-3, -13])));
      paint(accent, turned(box(-6, 6, 12, 3)));
      paint(ink, turned(box(-1.5, 9, 3, 7)));
      paint(accent, turned(disc(0, 17, 2)));
    }
  },
  // Three candles.
  "3": (paint, { ink, accent }) => {
    for (const [x, top] of [
      [6, 15],
      [16, 9],
      [26, 17],
    ] as const) {
      paint(ink, box(x - 3, top, 6, 33 - top));
      paint(ink, box(x - 5, 31, 10, 3));
      paint(
        accent,
        polygon(
          [x, top - 9],
          [x + 3, top - 4],
          [x + 1, top - 1],
          [x - 1, top - 1],
          [x - 3, top - 4],
        ),
      );
    }
  },
  // A moth with four wings.
  "4": (paint, { ink, paper, accent }) => {
    for (const side of [-1, 1]) {
      paint(
        ink,
        polygon([16, 14], [16 + side * 15, 3], [16 + side * 16, 13], [16 + side * 9, 21], [16, 21]),
      );
      paint(
        ink,
        polygon(
          [16, 19],
          [16 + side * 11, 21],
          [16 + side * 10, 32],
          [16 + side * 5, 33],
          [16, 24],
        ),
      );
      paint(accent, disc(16 + side * 10.5, 11, 3));
      paint(ink, disc(16 + side * 10.5, 11, 1.2));
      paint(ink, line(1, [16, 10], [16 + side * 4, 3], [16 + side * 6, 2]));
    }
    paint(paper, box(14.5, 11, 3, 17));
    paint(ink, box(15, 9, 2, 20));
  },
  // A hand with five fingers and an eye.
  "5": (paint, { ink, paper, accent }) => {
    paint(ink, line(4.4, [10, 20], [8, 7]));
    paint(ink, line(4.4, [14, 18], [13.5, 3]));
    paint(ink, line(4.4, [19, 18], [19.5, 4]));
    paint(ink, line(4.2, [23, 20], [25, 9]));
    paint(ink, line(4.4, [10, 28], [3, 20]));
    paint(ink, polygon([8, 17], [25, 17], [25, 27], [21, 35], [12, 35], [8, 28]));
    paint(paper, polygon([10, 25], [16.5, 20], [23, 25], [16.5, 30]));
    paint(accent, disc(16.5, 25, 3));
    paint(ink, disc(16.5, 25, 1.3));
  },
  // A cylinder with six chambers.
  "6": (paint, { ink, paper, accent }) => {
    paint(ink, disc(16, 18, 15.5));
    paint(accent, disc(16, 18, 2.5));
    for (let i = 0; i < 6; i++) {
      const [x, y] = around(16, 18, 9.5, i / 6);
      paint(i === 0 ? accent : paper, disc(x, y, 3.5));
    }
  },
  // A star with seven points.
  "7": (paint, { ink, paper, accent }) => {
    paint(ink, star(7, 17, 7.5));
    paint(paper, disc(16, 18, 6));
    paint(accent, disc(16, 18, 4));
  },
  // A snake in the shape of the number.
  "8": (paint, { ink, paper, accent }) => {
    paint(ink, ring(16, 10, 7, 4.5));
    paint(ink, ring(16, 25, 8, 4.5));
    for (let i = 0; i < 8; i++) paint(accent, disc(...around(16, 25, 8, i / 8 + 0.06), 1));
    for (let i = 1; i < 6; i++) paint(accent, disc(...around(16, 10, 7, i / 6 + 0.25), 1));
    paint(paper, line(2, [19, 0], [24, 5]));
    paint(ink, polygon([19, 1], [27, 1], [29, 5], [25, 8], [20, 6]));
    paint(accent, box(24, 3, 2, 2));
    paint(accent, line(1, [28, 5], [31, 7]));
  },
  // A cat, which has nine lives.
  "9": (paint, { ink, paper, accent }) => {
    paint(
      ink,
      polygon([3, 1], [12, 9], [20, 9], [29, 1], [30, 20], [24, 30], [16, 33], [8, 30], [2, 20]),
    );
    for (const side of [-1, 1]) {
      const x = 16 + side * 7;
      paint(accent, polygon([x - 4.5, 18], [x, 14], [x + 4.5, 18], [x, 22]));
      paint(ink, box(x - 0.7, 14, 1.6, 8));
      paint(paper, line(1, [16 + side * 5, 27], [16 + side * 13, 25]));
      paint(paper, line(1, [16 + side * 5, 28], [16 + side * 12, 30]));
    }
    paint(paper, polygon([14, 23], [18, 23], [16, 26]));
  },
  // Ten coins in two stacks.
  "10": (paint, { ink, accent }) => {
    for (const [x, bottom] of [
      [9, 32],
      [23, 30],
    ] as const) {
      for (let i = 0; i < 5; i++) {
        paint(ink, ellipse(x, bottom - i * 5, 8.5, 4));
        paint(accent, ellipse(x, bottom - 1.5 - i * 5, 7, 2.6));
      }
      paint(ink, ellipse(x, bottom - 21.5, 3, 1));
    }
  },
  // A jester.
  J: (paint, { ink, paper, accent }) => {
    paint(
      ink,
      polygon(
        [8, 17],
        [6, 9],
        [1, 13],
        [3, 3],
        [12, 2],
        [16, 8],
        [20, 2],
        [29, 3],
        [31, 13],
        [26, 9],
        [24, 17],
      ),
    );
    for (const [x, y] of [
      [1.5, 14.5],
      [16, 3],
      [30.5, 14.5],
    ] as const)
      paint(accent, disc(x, y, 2.4));
    paint(ink, ellipse(16, 23, 9.5, 11.5));
    paint(paper, ellipse(16, 22.5, 7.5, 9.5));
    paint(accent, box(7, 14, 18, 2.5));
    for (const side of [-1, 1]) {
      paint(
        ink,
        polygon([16 + side * 4, 17], [16 + side * 6, 21], [16 + side * 4, 25], [16 + side * 2, 21]),
      );
    }
    paint(ink, line(1.6, [11, 26], [13, 29], [19, 29], [21, 26]));
  },
  // A queen behind a mask.
  Q: (paint, { ink, paper, accent }) => {
    paint(ink, ellipse(16, 21, 13, 15));
    paint(paper, ellipse(16, 21, 8, 11.5));
    paint(accent, polygon([6, 10], [4, 0], [11, 5], [16, -1], [21, 5], [28, 0], [26, 10]));
    paint(ink, disc(16, 6, 1.6));
    paint(
      ink,
      polygon([6, 15], [16, 17], [26, 15], [24, 23], [18, 23], [16, 20], [14, 23], [8, 23]),
    );
    for (const side of [-1, 1]) paint(accent, ellipse(16 + side * 5, 19, 2.4, 1.4));
    paint(ink, polygon([12.5, 28], [16, 26.5], [19.5, 28], [16, 30.5]));
  },
  // A dead king.
  K: (paint, { ink, paper, accent }) => {
    paint(ink, ellipse(16, 20, 13, 11.5));
    paint(ink, box(8, 26, 16, 10));
    paint(paper, ellipse(16, 20, 11, 9.5));
    paint(paper, box(10, 26, 12, 8));
    paint(accent, polygon([4, 12], [2, 1], [9, 6], [16, -1], [23, 6], [30, 1], [28, 12]));
    for (const x of [9, 16, 23]) paint(ink, disc(x, 9, 1.4));
    for (const side of [-1, 1]) paint(ink, disc(16 + side * 5, 20, 3.6));
    paint(ink, polygon([16, 23], [18, 27], [14, 27]));
    for (const x of [12.5, 15.5, 18.5]) paint(ink, box(x, 29, 1, 5));
  },
};

/** Draws the picture of a rank with hard edges. */
export function drawRankPicture(
  context: CanvasRenderingContext2D,
  rank: Exclude<Rank, "A">,
  colors: PictureColors,
  left: number,
  top: number,
) {
  PICTURES[rank]((color, shape) => {
    const canvas = document.createElement("canvas");
    canvas.width = PICTURE_WIDTH;
    canvas.height = PICTURE_HEIGHT;
    const layer = getContext(canvas);
    layer.fillStyle = color;
    layer.strokeStyle = color;
    shape(layer);
    const image = layer.getImageData(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
    for (let i = 3; i < image.data.length; i += 4) {
      image.data[i] = (image.data[i] ?? 0) > 120 ? 255 : 0;
    }
    layer.putImageData(image, 0, 0);
    context.drawImage(canvas, left, top);
  }, colors);
}

function polygon(...points: readonly Point[]): Shape {
  return (context) => {
    context.beginPath();
    for (const point of points) context.lineTo(...point);
    context.fill();
  };
}

function line(width: number, ...points: readonly Point[]): Shape {
  return (context) => {
    context.lineWidth = width;
    context.lineCap = "round";
    context.beginPath();
    for (const point of points) context.lineTo(...point);
    context.stroke();
  };
}

function box(x: number, y: number, width: number, height: number): Shape {
  return (context) => context.fillRect(x, y, width, height);
}

function ellipse(x: number, y: number, radiusX: number, radiusY: number): Shape {
  return (context) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    context.fill();
  };
}

function disc(x: number, y: number, radius: number): Shape {
  return ellipse(x, y, radius, radius);
}

function ring(x: number, y: number, radius: number, width: number): Shape {
  return (context) => {
    context.lineWidth = width;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
  };
}

function star(points: number, outer: number, inner: number): Shape {
  return polygon(
    ...Array.from({ length: points * 2 }, (_, i) =>
      around(16, 18, i % 2 === 0 ? outer : inner, i / (points * 2)),
    ),
  );
}

/** A point on a circle. A share of 0 is the top. */
function around(x: number, y: number, radius: number, share: number): Point {
  const angle = share * Math.PI * 2;
  return [x + radius * Math.sin(angle), y - radius * Math.cos(angle)];
}
