import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { prefersReducedMotion } from "./reducedMotion";
import { getEye, seatView } from "./seatView";

const TARGET = new Vector3(0, 0.42, 0);
/** In radians. Enough to see the other seats, but not to turn around. */
const MAX_TURN = 0.3;
const MAX_NOD = 0.08;

/** Sits at one seat, faces the dealer, and turns slightly toward the pointer. */
export function SeatCamera({ seat }: { seat: number }) {
  const invalidate = useThree((state) => state.invalidate);
  const wanted = useRef({ turn: 0, nod: 0 });
  const isOnScene = useRef(false);
  const current = useRef({ turn: 0, nod: 0 });

  useEffect(() => {
    // The interface covers the canvas, so listen on the window.
    function look({ clientX, clientY, target }: PointerEvent) {
      isOnScene.current = target instanceof HTMLCanvasElement;
      const x = (clientX / window.innerWidth) * 2 - 1;
      const y = (clientY / window.innerHeight) * 2 - 1;
      const isStill = prefersReducedMotion();
      const turn = isStill ? 0 : -MAX_TURN * ease(x);
      const nod = isStill ? 0 : -MAX_NOD * ease(y);
      if (turn === wanted.current.turn && nod === wanted.current.nod) return;
      wanted.current = { turn, nod };
      invalidate();
    }
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, [invalidate]);

  useFrame(({ camera, events }, delta) => {
    // Cards also move below a pointer that rests.
    if (isOnScene.current) events.update?.();
    const now = current.current;
    // After a break without frames, delta would be huge.
    const step = Math.min(delta, 0.05);
    now.turn = MathUtils.damp(now.turn, wanted.current.turn, 4, step);
    now.nod = MathUtils.damp(now.nod, wanted.current.nod, 4, step);

    Object.assign(seatView, now);
    camera.position.copy(getEye(seat));
    camera.lookAt(TARGET);
    camera.rotateOnWorldAxis(UP, now.turn);
    camera.rotateX(now.nod);

    const rest = Math.abs(now.turn - wanted.current.turn) + Math.abs(now.nod - wanted.current.nod);
    if (rest > 0.0005) invalidate();
  });

  return null;
}

const UP = new Vector3(0, 1, 0);

/** Hardly moves near the center, where the player clicks, and more toward the edges. */
function ease(value: number): number {
  return 0.25 * value + 0.75 * value ** 3;
}
