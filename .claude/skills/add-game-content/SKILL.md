---
name: add-game-content
description: How to design and add jokers, table rules and shop services. Use when creating new game content or changing the effect, price or balance of existing content.
---

# Add game content

## Design check

- It changes a decision the player makes, not only the size of a number.
- The effect fits in one or two short sentences.
- It uses the terms from `docs/game-design.md`.
- It has at least one interesting combination with existing content, and no endless loop.
- A table rule is hard but still beatable without a specific joker.
- Name and text are original, not taken from Balatro or another game.

New content needs the owner's approval before it is built. Add the approved entry to
`docs/game-design.md` first.

## Implementation

1. Add the definition to `src/engine/content/` and register it with a stable, unique id. Never
   rename an id after release, because saves refer to it.
2. Use the existing hooks. If none fits, add a general hook that other content could use too. Do
   not check for a specific id in the core engine.
3. Take randomness only from the engine's seeded generator.
4. Emit an event when the effect triggers, so the player can see why the score changed.
5. Keep the displayed text next to the definition so that it matches the effect.

## Tests

- It triggers when it should, and stays inactive when it should not.
- The exact score matches a hand-calculated example.
- It works together with one other joker and one table rule that affect the same step.

## Balance

Follow the `balancing` skill: run `pnpm balance` before and after the change and put the numbers that
changed in the pull request. They guide the discussion; playtesting decides.
