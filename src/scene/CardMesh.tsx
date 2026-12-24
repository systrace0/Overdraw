import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh, Texture } from "three";
import type { Card } from "../engine/cards";
import { CARD_SIZE, HELD_SCALE, type Pose } from "./cardPoses";
import { getBackTexture, getFaceTexture } from "./cardTextures";
import { prefersReducedMotion } from "./reducedMotion";

/** Higher is faster. A card needs a bit more than a third of a second. */
const FLIGHT_SPEED = 11;
const EDGE = "#cbb98f";

/** Floating is so slow that more frames would look the same, but cost battery. */
const FLOAT_FRAME_MS = 50;
let floatTimer: ReturnType<typeof setTimeout> | undefined;
let redraw: () => void;
/** A floating card always trails a little behind its place. In world units and radians. */
const FLOAT_LAG = { distance: 0.004, angle: 0.02 };
const ARRIVED = { distance: 0.001, angle: 0.005 };
/** How far a marked card rises. */
const LIFT = 0.06;

/** All floating cards share one timer. */
function invalidateLater(invalidate: () => void) {
  // The canvas can be replaced while the timer runs, so the latest one counts.
  redraw = invalidate;
  floatTimer ??= setTimeout(() => {
    floatTimer = undefined;
    redraw();
  }, FLOAT_FRAME_MS);
}

interface CardMeshProps {
  card: Card;
  from: Pose;
  /** Where the card belongs at this moment. */
  getPose(time: number): Pose;
  /** Moves the whole time, not only on its way. */
  isFloating?: boolean;
  isMarked?: boolean;
  onPick?: (() => void) | undefined;
  /** Called when the pointer enters or leaves a card that can be picked. */
  onMark?: ((isMarked: boolean) => void) | undefined;
}

/** A card that slides from a deck to its place, and follows when that place changes. */
export function CardMesh(props: CardMeshProps) {
  const { card, from, getPose, isFloating = false, isMarked = false, onPick, onMark } = props;
  const mesh = useRef<Mesh>(null);
  const hasStarted = useRef(false);

  useFrame(({ clock, invalidate }, delta) => {
    if (!mesh.current) return;
    const isStill = prefersReducedMotion();
    const target = getPose(isStill ? 0 : clock.elapsedTime);
    if (isMarked) target.position.y += LIFT;
    const { position, quaternion, scale } = mesh.current;
    if (!hasStarted.current) {
      position.copy(from.position);
      quaternion.copy(from.rotation);
      scale.setScalar(from.scale);
      hasStarted.current = true;
    }
    // After a break without frames, delta would be huge.
    const share = isStill ? 1 : 1 - Math.exp(-FLIGHT_SPEED * Math.min(delta, 0.05));
    position.lerp(target.position, share);
    quaternion.slerp(target.rotation, share);
    scale.lerp({ x: target.scale, y: target.scale, z: target.scale }, share);

    const limit = isFloating ? FLOAT_LAG : ARRIVED;
    const isThere =
      position.distanceTo(target.position) < limit.distance &&
      quaternion.angleTo(target.rotation) < limit.angle;
    if (isStill) return;
    if (!isThere) invalidate();
    else if (isFloating) invalidateLater(invalidate);
  });

  return (
    <mesh
      ref={mesh}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onPick?.();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onMark?.(true);
      }}
      onPointerOut={() => onMark?.(false)}
    >
      <boxGeometry args={[CARD_SIZE.width, CARD_SIZE.height, CARD_SIZE.depth]} />
      {[0, 1, 2, 3].map((side) => (
        <meshStandardMaterial key={side} attach={`material-${side}`} color={EDGE} />
      ))}
      <CardSide side={4} texture={getFaceTexture(card, isFloating ? "held" : "table")} />
      <CardSide side={5} texture={getBackTexture()} />
      {isMarked && (
        // Keeps the pointer on the card where its lower edge was before it rose.
        <mesh position-y={-LIFT / HELD_SCALE} visible={false}>
          <planeGeometry args={[CARD_SIZE.width, CARD_SIZE.height]} />
        </mesh>
      )}
    </mesh>
  );
}

/** Cards glow a little. The lamp is behind the player's cards and would leave them in the dark. */
function CardSide({ side, texture }: { side: number; texture: Texture }) {
  return (
    <meshStandardMaterial
      attach={`material-${side}`}
      map={texture}
      emissive="#ffe6c0"
      emissiveMap={texture}
      emissiveIntensity={0.36}
      roughness={0.8}
    />
  );
}
