# Roadmap

Each milestone ends with a review by the project owner before the next one starts.

## M0: Foundation

- [ ] Design doc, agent rules, skills and subagents
- [ ] GitHub repository with a protected `main`

## M1: Project scaffold

- [ ] Vite, React, TypeScript and React Three Fiber setup
- [ ] ESLint, Prettier, Vitest and Playwright
- [ ] CI on every pull request

## M2: Engine

- [ ] Seeded randomness, decks and hand evaluation
- [ ] Hand flow: hit, stand, double down, swap, dealer turn
- [ ] Scoring, tables, run progression and shop
- [ ] The 5 jokers and 3 table rules of the slice
- [ ] Simulation script with a simple bot, to check target scores

## M3: Playable vertical slice

- [ ] 3D table, cards and lamp lighting
- [ ] HUD, shop, and win and loss screens
- [ ] First version of the dither effect, with a strength setting
- [ ] Preview deployment

**Gate: playtest.** Decide what stays, changes or goes before adding content.

## M4: Full solo game

- [ ] Configurable run length, 10 tables by default
- [ ] More jokers, table rules, bosses and shop services
- [ ] Balancing, sound, animation and final art

## M5: Multiplayer

- [ ] Server-authoritative rooms that run the same engine
- [ ] Shared-seed race with a ranking after each table

## Idea backlog

Not committed. Pick from here after the playtest.

- Choose between two tables, one of them harder with a better reward
- Side bets, such as "I win this hand with exactly 20"
- Split, as an unlockable action
- Special cards: glass (x mult, may break), gold (pays cash), wild ace
- Dealers with personalities, each tied to a style of table rule
- Daily run with a fixed seed for everyone
- Starting decks with different strengths
- Multiplayer sabotage, such as sending a table rule to a rival
- Multiplayer draft, where players pick jokers from a shared shop
