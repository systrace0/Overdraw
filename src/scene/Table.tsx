const TABLE_RADIUS = 2.3;

const CARDS = [
  { x: -0.38, z: 0.95, turn: 0.06 },
  { x: 0.38, z: 0.95, turn: -0.05 },
  { x: -0.38, z: -0.7, turn: -0.03 },
  { x: 0.38, z: -0.7, turn: 0.04 },
];

/** Placeholder table. The top of the felt is at y = 0. */
export function Table() {
  return (
    <group>
      <mesh position-y={-0.06} receiveShadow>
        <cylinderGeometry args={[TABLE_RADIUS, TABLE_RADIUS, 0.12, 96]} />
        <meshStandardMaterial color="#1f5a43" roughness={0.95} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={-0.02} castShadow receiveShadow>
        <torusGeometry args={[TABLE_RADIUS, 0.13, 32, 128]} />
        <meshStandardMaterial color="#5b3019" roughness={0.45} />
      </mesh>
      <mesh position-y={-0.85} castShadow>
        <cylinderGeometry args={[0.3, 0.6, 1.5, 48]} />
        <meshStandardMaterial color="#3d2011" roughness={0.6} />
      </mesh>
      {CARDS.map(({ x, z, turn }) => (
        <mesh key={`${x}:${z}`} position={[x, 0.012, z]} rotation-y={turn} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.016, 0.7]} />
          <meshStandardMaterial color="#e9dcc3" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}
