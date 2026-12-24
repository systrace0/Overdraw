import { DoubleSide } from "three";

export function Lamp() {
  return (
    <group position={[0, 2.3, 0]}>
      <spotLight
        color="#ffb765"
        intensity={45}
        angle={1}
        penumbra={0.8}
        distance={9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.12, 0.6, 0.38, 64, 1, true]} />
        <meshStandardMaterial
          color="#31503f"
          emissive="#3a1c08"
          roughness={0.4}
          metalness={0.3}
          side={DoubleSide}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.1, 32, 32]} />
        <meshBasicMaterial color="#ffe2b0" />
      </mesh>
      <mesh position-y={1.8}>
        <cylinderGeometry args={[0.012, 0.012, 3, 12]} />
        <meshStandardMaterial color="#1a1210" />
      </mesh>
    </group>
  );
}
