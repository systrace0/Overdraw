import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { useSettingsStore, type DitherStrength } from "../store/settingsStore";
import { DitherRenderer, type DitherLook } from "./DitherRenderer";

const LOOKS: Record<Exclude<DitherStrength, "off">, DitherLook> = {
  light: { lines: 400, brightnessSteps: 16 },
  strong: { lines: 270, brightnessSteps: 9 },
};

/** Takes over the rendering of the whole scene. */
export function Dither() {
  const strength = useSettingsStore(({ dither }) => dither);
  const invalidate = useThree((state) => state.invalidate);
  const [renderer] = useState(() => new DitherRenderer());

  useEffect(() => () => renderer.dispose(), [renderer]);
  useEffect(() => invalidate(), [invalidate, strength]);

  // A priority above 0 turns off the normal rendering.
  useFrame(({ gl, scene, camera }) => {
    if (strength === "off") gl.render(scene, camera);
    else renderer.render(gl, scene, camera, LOOKS[strength]);
  }, 1);

  return null;
}
