import { useMemo } from "react";
import { ExtrudeGeometry, Float32BufferAttribute, ShapeGeometry } from "three";
import { createFeltTexture, toFeltUv } from "./feltTexture";
import { createFeltShape, createRimShape } from "./tableShape";

/** Including the bevel at the top and at the bottom. */
const RIM_HEIGHT = 0.19;
const RIM_BEVEL = 0.05;
/** How far the rim reaches down along the edge of the felt. */
const RIM_SINK = 0.07;

/** Half-round saloon table. */
export function Table() {
  const felt = useMemo(() => createFelt(), []);
  const texture = useMemo(() => createFeltTexture(), []);
  const rim = useMemo(() => createRim(), []);
  return (
    <group>
      <group rotation-x={-Math.PI / 2}>
        <mesh geometry={felt} receiveShadow>
          <meshStandardMaterial map={texture} roughness={1} />
        </mesh>
        <mesh geometry={rim} position-z={-RIM_SINK} castShadow receiveShadow>
          <meshStandardMaterial color="#6b3517" roughness={0.38} />
        </mesh>
      </group>
      <mesh position={[0, -0.85, 0.5]} castShadow>
        <cylinderGeometry args={[0.45, 0.7, 1.5, 48]} />
        <meshStandardMaterial color="#3d2011" roughness={0.6} />
      </mesh>
    </group>
  );
}

function createFelt() {
  const geometry = new ShapeGeometry(createFeltShape(), 64);
  const position = geometry.getAttribute("position");
  const uvs = Array.from({ length: position.count }, (_, i) =>
    toFeltUv(position.getX(i), position.getY(i)),
  );
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs.flat(), 2));
  return geometry;
}

function createRim() {
  return new ExtrudeGeometry(createRimShape(), {
    depth: RIM_HEIGHT - 2 * RIM_BEVEL,
    bevelSize: RIM_BEVEL,
    bevelThickness: RIM_BEVEL,
    bevelOffset: -RIM_BEVEL,
    bevelSegments: 8,
    curveSegments: 64,
  });
}
