import { Canvas } from "@react-three/fiber";
import { Lamp } from "./Lamp";
import { Table } from "./Table";

const ROOM_COLOR = "#0b0807";

export default function TableScene() {
  return (
    <Canvas
      shadows="percentage"
      // Nothing moves yet, so render only when something changes.
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 3.1, 4.6], fov: 45 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.4, 0)}
    >
      <color attach="background" args={[ROOM_COLOR]} />
      <fog attach="fog" args={[ROOM_COLOR, 5, 12]} />
      <hemisphereLight args={["#5a4a63", "#1a100b", 0.5]} />
      <Lamp />
      <Table />
      <mesh rotation-x={-Math.PI / 2} position-y={-1.6} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#2a1a12" roughness={0.9} />
      </mesh>
    </Canvas>
  );
}
