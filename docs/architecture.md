# Architecture

## Stack

| Area | Choice | Reason |
|---|---|---|
| Language | TypeScript, strict mode | Safe refactoring while rules change often |
| Build | Vite, pnpm | Fast and simple |
| 3D | Three.js through React Three Fiber | Full 3D and custom shaders, in the same model as the UI |
| UI | React DOM | Crisp text, accessibility, easy testing |
| Client state | Zustand | Small, works inside and outside React |
| Tests | Vitest, Playwright | Engine rules and full browser flows |

## Layout

One package with strict boundaries. Split it into workspaces only when a server needs the engine.

```
src/
  engine/    Pure game logic. No React, Three.js, DOM or I/O.
    content/ Jokers and table rules
  store/     Connects the engine to the client
  art/       Pixel art drawn in code: cards, jokers, lettering, dither
  scene/     3D table, cards, lighting, post-processing
  ui/        HUD, shop, help, home screen and pause
sim/         Bots that play thousands of runs, for the balance report
e2e/         Playwright tests
```

Imports point one way: `ui` and `scene` -> `store` -> `engine`. The engine imports nothing from
the other folders. ESLint enforces this. `ui` and `scene` may also use `art`, which only knows the
types of the engine.

## Interface as pictures

Visible words and objects of the interface are small canvas pictures that are scaled up without
smoothing. The DOM also describes them in real text, hidden from view, so that screen readers
and tests can use it. The cards of the 3D scene are described the same way.

## Engine rules

- The entry point is `applyAction(state, action) -> { state, events }`. It never mutates input.
- State is plain, serializable JSON. That gives us saves, replays and network sync.
- Invalid actions return a typed error and leave the state unchanged.
- `events` describe what happened in order, such as `cardDealt` or `jokerTriggered`. The client
  animates events; it never works out rules itself.
- All randomness comes from the seeded generator held in the state. `Math.random()` and
  `Date.now()` are forbidden in the engine.
- Player deck, dealer deck, shop and table rules each use their own random stream, so buying
  something in the shop does not change the next table's rule.
- Jokers and table rules are data plus hooks in a registry. The core never checks for a specific
  joker by name.

## Multiplayer later

The server will run the same engine and own the state. Clients send actions and receive events
and a view of the state without hidden information, such as the seed and face-down cards. Nothing
is built for this now beyond following the engine rules above.
