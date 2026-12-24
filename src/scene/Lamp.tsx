import { DoubleSide } from "three";

/** Hangs over the table and lights almost everything in the room. */
export function Lamp() {
  return (
    <group position={[0, 2.05, 0.1]}>
      <spotLight
        color="#ffd6a3"
        intensity={38}
        angle={1.12}
        penumbra={0.75}
        distance={9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-radius={3}
      />
      {/* Light that the felt throws back, so that shadows keep some color. */}
      <pointLight position-y={-1.2} color="#ff9a5c" intensity={0.9} distance={4} />
      <mesh position-y={0.1}>
        <cylinderGeometry args={[0.1, 0.5, 0.3, 64, 1, true]} />
        <meshStandardMaterial
          color="#4c5a34"
          emissive="#3d1f08"
          roughness={0.45}
          metalness={0.2}
          side={DoubleSide}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.09, 32, 32]} />
        <meshBasicMaterial color="#ffe2b0" />
      </mesh>
      <mesh position-y={1.7}>
        <cylinderGeometry args={[0.012, 0.012, 3, 12]} />
        <meshStandardMaterial color="#1a1210" />
      </mesh>
    </group>
  );
}
