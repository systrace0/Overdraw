/** 4 x 4 Bayer matrix, the same pattern as in the shader of the scene. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BRIGHTNESS_STEPS = 9;

/** Multiplies the brightness by `light` and turns the result into a few dithered steps. */
export function dither(image: ImageData, light: (x: number, y: number) => number) {
  const { data, width } = image;
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % width;
    const y = Math.floor(i / 4 / width);
    const [red = 0, green = 0, blue = 0] = data.subarray(i, i + 3);
    const brightness = Math.max(red, green, blue) / 255;
    if (brightness === 0) continue;
    const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
    const wanted = Math.min(1, brightness * light(x, y));
    const stepped = Math.floor(wanted * BRIGHTNESS_STEPS + threshold) / BRIGHTNESS_STEPS;
    const factor = stepped / brightness;
    data[i] = red * factor;
    data[i + 1] = green * factor;
    data[i + 2] = blue * factor;
  }
}

/** A small tile of dark dots that turns a plain surface into a dithered one. */
export function createDitherTile(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 4;
  const context = canvas.getContext("2d");
  BAYER.forEach((threshold, i) => {
    if (!context || threshold >= 6) return;
    context.fillStyle = "rgb(0 0 0 / 45%)";
    context.fillRect(i % 4, Math.floor(i / 4), 1, 1);
  });
  return canvas;
}
