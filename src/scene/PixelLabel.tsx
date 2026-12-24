import { useEffect, useMemo } from "react";
import { drawPixelText, type PixelTextStyle } from "../art/pixelText";
import { toTexture } from "./cardTextures";

interface PixelLabelProps extends PixelTextStyle {
  text: string;
  position: [number, number, number];
  /** Turn around the vertical axis, to face a seat. */
  turn: number;
  /** World units per picture pixel. */
  scale: number;
}

/** Text that stands in the room. It is always readable, also in the dark. */
export function PixelLabel({ text, position, turn, scale, ...style }: PixelLabelProps) {
  const { size, color, shadow, depth, slant } = style;
  const texture = useMemo(
    () =>
      toTexture(
        drawPixelText(text, {
          size,
          color,
          ...(shadow && { shadow }),
          ...(depth && { depth }),
          ...(slant && { slant }),
        }),
      ),
    [text, size, color, shadow, depth, slant],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  const { width, height } = texture.image as HTMLCanvasElement;
  return (
    <mesh position={position} rotation={[-0.3, turn, 0, "YXZ"]} renderOrder={1}>
      <planeGeometry args={[width * scale, height * scale]} />
      <meshBasicMaterial map={texture} transparent depthTest={false} fog={false} />
    </mesh>
  );
}
