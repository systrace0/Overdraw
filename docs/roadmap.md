# Roadmap

Each milestone ends with a review by the project owner before the next one starts.

## M0: Foundation

- [x] Design doc, agent rules, skills and subagents
- [ ] GitHub repository with a protected `main`

## M1: Project scaffold

- [x] Vite, React, TypeScript and React Three Fiber setup
- [x] ESLint, Prettier, Vitest and Playwright
- [x] CI on every pull request

## M2: Engine

- [x] Seeded randomness, decks and hand evaluation
- [x] Hand flow: hit, stand, double down, swap, dealer turn
- [x] Scoring, tables, run progression and shop with card removal
- [ ] The 5 jokers, their offers in the shop, and the 3 table rules of the slice
- [ ] Simulation script with a simple bot, to check target scores

## M3: Playable vertical slice

- [ ] Half-round blackjack table with a simple dealer, cards and lamp lighting
- [ ] HUD, shop, and win and loss screens
- [ ] Main pixel font and announcements
- [ ] First version of the dither effect, with a strength setting
- [ ] Preview deployment

**Gate: playtest.** Decide what stays, changes or goes before adding content.

## M4: Full solo game

- [ ] Configurable run length, 10 tables by default
- [ ] More jokers, table rules, bosses and shop services
- [ ] Balancing, sound, animation and final art

## M5: Multiplayer

- [ ] Server-authoritative rooms that run the same engine
- [ ] Up to 4 players at one table
- [ ] Shared-seed race with a ranking after each table
- [ ] Sabotage, see below

## Idea backlog

Not committed. Pick from here after the playtest.

- Choose between two tables, one of them harder with a better reward
- Side bets, such as "I win this hand with exactly 20"
- Split, as an unlockable action
- Special cards: glass (x mult, may break), gold (pays cash), wild ace
- Dealers with personalities, each tied to a style of table rule
- Daily run with a fixed seed for everyone
- Starting decks with different strengths
- Multiplayer draft, where players pick jokers from a shared shop
- Betting: stake chips before a hand to raise the risk and the reward

### Sabotage

Items that affect a rival's next hand. Each use triggers a full-screen announcement.

- **Blindfold:** cards the rival draws stay face down until they stand. They have to decide with
  only their opening cards known.
- **Scramble:** the numbers on the rival's cards keep changing. If only the display changed, the
  rival could simply remember the real values. So the values really are rerolled, and the rival
  sees only a possible range, such as 14 to 18, until they stand.
- **House rule:** send a table rule to a rival for one hand.

Guidelines:

- The victim still has a decision to make. Sabotage adds risk, it does not skip a turn.
- It lasts one hand, and the same player cannot be hit twice in a row.
- There is a way to defend, such as a joker that blocks or returns it.
- Try each effect in solo first, as a table rule or a boss ability. That shows whether it is fun
  before multiplayer exists.

### Open question: turns in multiplayer

- **One after another** makes sabotage visible and gives everyone something to watch, but three
  players wait. It would need a turn timer.
- **All at once** is faster, but sabotage has to be used between hands.

Decide this with a prototype at the start of M5.
