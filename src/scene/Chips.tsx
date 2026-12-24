import { polar, SEAT_ANGLES, FELT_BACK } from "./tableShape";

const CHIP_RADIUS = 0.085;
const CHIP_HEIGHT = 0.026;
const COLORS = { red: "#a3281f", bone: "#d9c6a0", olive: "#59602f", black: "#1d1815" };

type Position = [number, number, number];

/** Chips lie slightly askew, so that a stack looks stacked by hand. */
function Stack({ position, count, color }: { position: Position; count: number; color: string }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={i}
          position={[Math.sin(i * 2.4) * 0.006, (i + 0.5) * CHIP_HEIGHT, Math.cos(i * 1.7) * 0.006]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT * 0.86, 28]} />
          <meshStandardMaterial color={i % 4 === 3 ? COLORS.bone : color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/** The dealer's wooden tray with rows of lying chips. */
function Tray() {
  const rows = [COLORS.black, COLORS.red, COLORS.bone, COLORS.olive, COLORS.red, COLORS.black];
  return (
    <group position={[0, 0.03, -FELT_BACK + 0.24]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.08, 0.4]} />
        <meshStandardMaterial color="#4a2611" roughness={0.5} />
      </mesh>
      {rows.map((color, i) => (
        <mesh key={i} position={[(i - 2.5) * 0.215, 0.06, 0]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[CHIP_RADIUS, CHIP_RADIUS, 0.32, 28]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

export function Chips({ seat }: { seat: number }) {
  const angle = SEAT_ANGLES[seat] ?? 0;
  return (
    <>
      <Tray />
      <Stack position={polar(angle + 0.24, 1.95)} count={9} color={COLORS.red} />
      <Stack position={polar(angle + 0.33, 1.9)} count={6} color={COLORS.olive} />
      <Stack position={polar(angle + 0.27, 1.76)} count={4} color={COLORS.black} />
    </>
  );
}
