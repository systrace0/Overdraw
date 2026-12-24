import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { DitherRenderer } from "./DitherRenderer";

/** Takes over the rendering of the whole scene. */
export function Dither() {
  const [renderer] = useState(() => new DitherRenderer());
  useEffect(() => () => renderer.dispose(), [renderer]);
  // A priority above 0 turns off the normal rendering.
  useFrame(({ gl, scene, camera }) => renderer.render(gl, scene, camera), 1);
  return null;
}
