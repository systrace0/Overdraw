import { Canvas } from "@react-three/fiber";
import { Cards } from "./Cards";
import { Chips } from "./Chips";
import { Dither } from "./Dither";
import { Lamp } from "./Lamp";
import { Room } from "./Room";
import { SeatCamera } from "./SeatCamera";
import { Table } from "./Table";

const DARKNESS = "#050302";
/** Solo play uses the second seat from the left. */
const OWN_SEAT = 1;
const EMPTY_SEATS = [0, 2, 3];

export default function TableScene() {
  return (
    <Canvas
      shadows="percentage"
      // Render only when something changes: the camera, a setting or the window size.
      frameloop="demand"
      // The picture has to match the pixels of the screen, also with browser zoom.
      dpr={[0.5, 3]}
      camera={{ fov: 50 }}
    >
      <color attach="background" args={[DARKNESS]} />
      <fog attach="fog" args={[DARKNESS, 4.5, 10]} />
      <hemisphereLight args={["#7d7280", "#3a2a20", 0.9]} />
      <Lamp />
      <Table />
      <Chips seat={OWN_SEAT} />
      <Cards seat={OWN_SEAT} />
      <Room emptySeats={EMPTY_SEATS} />
      <SeatCamera seat={OWN_SEAT} />
      <Dither />
    </Canvas>
  );
}
