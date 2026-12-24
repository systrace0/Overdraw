import { SEAT_ANGLES, polar } from "./tableShape";

const WALL_Z = -3.6;
const PANEL_COUNT = 17;
const PANEL_WIDTH = 0.8;

/** Barely visible, so that the light ends in a room and not in a void. */
export function Room({ emptySeats }: { emptySeats: readonly number[] }) {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-1.6} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#3a2417" roughness={0.9} />
      </mesh>
      {Array.from({ length: PANEL_COUNT }, (_, i) => (
        <mesh key={i} position={[(i - (PANEL_COUNT - 1) / 2) * PANEL_WIDTH, 0.6, WALL_Z]}>
          <boxGeometry args={[PANEL_WIDTH - 0.07, 4.4, 0.12]} />
          <meshStandardMaterial color="#6b4028" roughness={0.8} />
        </mesh>
      ))}
      <WallLight x={-2.4} />
      <WallLight x={2.4} />
      {emptySeats.map((seat) => (
        <Stool key={seat} seat={seat} />
      ))}
    </>
  );
}

function WallLight({ x }: { x: number }) {
  return (
    <group position={[x, 1.25, WALL_Z + 0.3]}>
      <pointLight color="#ffa860" intensity={2.2} distance={4.5} />
      <mesh>
        <cylinderGeometry args={[0.07, 0.05, 0.2, 24]} />
        <meshBasicMaterial color="#ffcf8a" />
      </mesh>
    </group>
  );
}

function Stool({ seat }: { seat: number }) {
  return (
    <group position={polar(SEAT_ANGLES[seat] ?? 0, 3.05, -0.55)}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.27, 0.14, 40]} />
        <meshStandardMaterial color="#5a2320" roughness={0.6} />
      </mesh>
      <mesh position-y={-0.55}>
        <cylinderGeometry args={[0.05, 0.05, 1, 16]} />
        <meshStandardMaterial color="#6b5a3a" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}
