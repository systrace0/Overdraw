import type { CSSProperties } from "react";

/** Finished pictures by key. The same words and cards show up again and again. */
const pictures = new Map<string, { url: string; width: number; height: number }>();

interface PixelImageProps {
  /** Must differ for every different picture. */
  id: string;
  draw(): HTMLCanvasElement;
}

/** Shows a drawing in the large pixels of the game. Purely visual, so it has no accessible name. */
export function PixelImage({ id, draw }: PixelImageProps) {
  let picture = pictures.get(id);
  if (!picture) {
    const canvas = draw();
    picture = { url: canvas.toDataURL(), width: canvas.width, height: canvas.height };
    pictures.set(id, picture);
  }
  const size = { "--w": picture.width, "--h": picture.height } as CSSProperties;
  return <img className="pixel-image" src={picture.url} alt="" style={size} draggable={false} />;
}
