import { CanvasTexture, NearestFilter, SRGBColorSpace } from "three";
import { drawCardBack, drawCardFace, type FaceLayout } from "../art/cardArt";
import type { Card } from "../engine/cards";

/** There are only 52 different faces in two layouts, so every texture is kept. */
const faces = new Map<string, CanvasTexture>();
let back: CanvasTexture | null = null;

export function getFaceTexture(card: Card, layout: FaceLayout): CanvasTexture {
  const key = `${layout} ${card.rank} ${card.suit}`;
  const texture = faces.get(key) ?? toTexture(drawCardFace(card, layout));
  faces.set(key, texture);
  return texture;
}

export function getBackTexture(): CanvasTexture {
  back ??= toTexture(drawCardBack());
  return back;
}

export function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = NearestFilter;
  texture.anisotropy = 8;
  return texture;
}
