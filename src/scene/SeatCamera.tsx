import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { prefersReducedMotion } from "./reducedMotion";
import { getEye, lookToward, seatView } from "./seatView";

const TARGET = new Vector3(0, 0.42, 0);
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
      const { turn, nod } = prefersReducedMotion()
        ? { turn: 0, nod: 0 }
        : lookToward(clientX / window.innerWidth, clientY / window.innerHeight, isOnScene.current);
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
