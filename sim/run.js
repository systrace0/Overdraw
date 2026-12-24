// Plays many runs with bots and prints a balance report. Usage: pnpm balance [runs per row]
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { createServer } from "vite";

const DEFAULT_RUNS = 1000;
const CHUNK_SIZE = 50;

/** Vite loads the TypeScript files of the game, so no other tool is needed for this. */
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
  logLevel: "error",
});
const { EXPERIMENTS, createReport } = await vite.ssrLoadModule("/sim/experiments.ts");
const { simulateRun } = await vite.ssrLoadModule("/sim/simulate.ts");

if (isMainThread) await main();
else work();

async function main() {
  const count = Number(process.argv[2] ?? DEFAULT_RUNS);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("Usage: pnpm balance [runs per row], for example: pnpm balance 4000");
  }
  const results = Object.fromEntries(
    Object.keys(EXPERIMENTS).map((name) => [name, new Array(count)]),
  );
  const chunks = Object.keys(EXPERIMENTS).flatMap((name) =>
    Array.from({ length: Math.ceil(count / CHUNK_SIZE) }, (_, i) => ({
      name,
      start: i * CHUNK_SIZE,
      end: Math.min(count, (i + 1) * CHUNK_SIZE),
    })),
  );
  // Half of the processor stays free for other work.
  const workerCount = Math.max(1, Math.floor(availableParallelism() / 2));
  await Promise.all(Array.from({ length: workerCount }, () => runWorker(chunks, results)));
  console.log(createReport(results));
  await vite.close();
}

/** Gives one worker chunk after chunk until none is left. */
function runWorker(chunks, results) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url));
    const sendNext = () => {
      const chunk = chunks.shift();
      if (chunk) worker.postMessage(chunk);
      else {
        resolve();
        void worker.terminate();
      }
    };
    worker.on("error", reject);
    // After the last chunk the promise is already settled, so this only reports a worker that died.
    worker.on("exit", (code) => reject(new Error(`A worker stopped early with code ${code}`)));
    worker.on("message", (done) => {
      done?.runs.forEach((run, i) => (results[done.name][done.start + i] = run));
      sendNext();
    });
  });
}

function work() {
  parentPort.on("message", ({ name, start, end }) => {
    const runs = [];
    // The number in the seed is the position in the results, so all rows play the same seeds.
    for (let i = start; i < end; i++) runs.push(simulateRun(`balance-${i}`, EXPERIMENTS[name]));
    parentPort.postMessage({ name, start, runs });
  });
  // Without a chunk, this only says that the worker is ready.
  parentPort.postMessage(null);
}
