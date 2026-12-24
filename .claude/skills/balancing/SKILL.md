---
name: balancing
description: How to measure and judge the difficulty and balance of the game with simulated runs. Use when adding or changing jokers, table rules, shop services, targets, prices or payouts, or when something feels too easy, too hard or useless.
---

# Balancing

Numbers show where to look. Playing decides whether something is fun, and the owner decides what
changes.

## Measure

`pnpm balance` plays 1000 runs per row and prints a Markdown report in about a minute.
`pnpm balance 4000` takes a few minutes, so run it in the background. Use it for every comparison
before and after a change, because 1000 runs are too few for small effects.

- Always run it before and after a change, with the same number of runs. Both play the same seeds.
- Change one number at a time. Otherwise nobody can tell what caused the difference.
- The ± of a gain or synergy belongs to that difference, so a value within it is not a result.
- Between two reports, a difference counts only if it is about 1.4 times as large as the ± of the row.
  If it is smaller, use more runs or say so.

## Read the report

Compare it with the balance goals in `docs/game-design.md`, then ask:

| Question | Where to look |
|---|---|
| Is the game too easy or too hard? | Whole runs, and the first table for beginners |
| Is one table a wall? | Tables: cleared by those who got there |
| Is a joker too strong or useless? | Single jokers: gain, and gain per Eurone |
| Does a joker feel dead? | Single jokers: hands it helped in |
| Is there a combination that breaks the game? | Pairs: runs won and synergy |
| Is a shop service worth its price? | What the shop adds: gain with its margin |

A joker with a small gain can still be good if it is fun to build around. A look at its best pair
shows whether that is possible.

## Limits of the bots

- The beginner never swaps or doubles down. Real players lie between beginner and expert.
- The expert maximizes the points of the current hand, even in the last hand, where only the target
  counts. This costs it a few wins, mostly at the last table.
- When it looks ahead, it draws cards with replacement and does not plan a double down after a swap.
- It does not save swaps, chase a win streak or play toward a joker over several hands. Jokers that
  need a plan look weaker than they are.
- Both buy whatever they can afford. A player who chooses well wins more often.
- They always remove a 6, 5 or 4, and never respin. The report says nothing about respins.
- The single joker rows assume that the player owns it from the first table on. In a real run it
  comes from the shop later, so its gain is smaller.
- The bot knows cards by rank only, and assumes a full deck for the dealer.

If new content depends on something the bot ignores, such as suits or the order of hands, improve
`sim/bot.ts` first. Otherwise the numbers for it are wrong. The bot must never use what a player
cannot see: the order of a deck or a face-down card.

## Suggest changes

1. Name the problem with its numbers and the goal it misses.
2. Prefer the smallest change to one number. Change an effect only if no number helps.
3. Try it, run the report again and show both results next to each other.
4. Check the pairs too: a fix for one joker can break another combination.

Numbers and effects are design changes. They need the owner's approval and an update of
`docs/game-design.md`, see the merge policy in `AGENTS.md`.
