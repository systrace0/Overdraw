---
name: testing
description: How to write and run unit tests and Playwright browser tests in this repository. Use when adding or changing behavior, writing tests, or investigating a failing or flaky test.
---

# Testing

## Which test

| Change | Test |
|---|---|
| Rules, scoring, jokers, table rules, shop | Vitest unit test next to the source file (`*.test.ts`) |
| A flow the player clicks through | Playwright test in `e2e/` |
| Lighting, shaders, look | Screenshot in the pull request, judged by a person |

Most tests belong in the engine. Keep Playwright tests few and focused on complete flows.

## Unit tests

- Test through `applyAction` where practical, not through internals.
- Arrange exact cards with a test helper. Do not search for a seed that happens to deal them.
- Name the rule: `it("counts an ace as 1 when 11 would bust")`.
- Cover boundaries: 21 and 22, several aces, empty deck, push, natural against drawn 21.
- Take expected values from `docs/game-design.md`, never by copying the current output.
- For randomness, check that the same seed and actions give the same result.

## Playwright tests

- Start with a fixed seed so every run is identical.
- Drive the game through UI buttons and find them by role and name. The 3D canvas has no DOM to
  query, so check results in the HUD.
- Wait for visible state, never for a fixed time. Use reduced motion.
- Fail the test on uncaught page errors.

## Flaky or failing tests

Find the cause. Do not add retries, loosen assertions or skip a test to get a green build. If the
test itself is wrong, explain why in the pull request.
