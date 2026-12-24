import { lazy, Suspense } from "react";
import { TitleOverlay } from "./ui/TitleOverlay";

// Three.js is large, so the UI shows up first and the scene follows.
const TableScene = lazy(() => import("./scene/TableScene"));

export function App() {
  return (
    <main className="app">
      <Suspense fallback={null}>
        <TableScene />
      </Suspense>
      <TitleOverlay />
    </main>
  );
}
