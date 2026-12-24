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
- [x] The 5 jokers and the 3 table rules of the slice
- [x] Main shop with joker offers and one respin per visit
- [x] Simulation script with bots, to check targets, jokers and prices

## M3: Playable vertical slice

- [x] Half-round blackjack table with lamp lighting
- [x] Seated camera that can look slightly to the sides
- [x] Floating own cards, and a dealer's deck that cards slide off
- [ ] Dummy dealer
- [x] First card and joker art in pixel and dither style
- [x] Interface in the look of the game, with the same dither: table, shop, win and loss
- [x] Home screen and pause menu
- [ ] Main pixel font and announcements
- [x] First version of the dither effect in the style of Buckshot Roulette
- [ ] Preview deployment

**Gate: playtest.** Decide what stays, changes or goes before adding content.

## M4: Full solo game

- [ ] Configurable run length, 10 tables by default
- [ ] More jokers, table rules, bosses and shop services
- [ ] Balancing, sound, animation and final art

## M5: Multiplayer

- [ ] Server-authoritative rooms that run the same engine
- [ ] Up to 4 players at one table, with dummy characters
- [ ] Every player gets their own shop. The next table starts once everyone is ready.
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
- English as a second language, only when the owner asks for it

### One-time and playable cards

Ideas from the owner after the first run with jokers. Both affect the game loop, the fun and the
fairness, so decide them together with the balancing.

- **Jokers that are used up:** some work only once and then disappear. Safety Net is the first
  candidate: it saves one hand and is gone. Others stay for the whole run, depending on how strong
  they are. Open: a lower price for one-time jokers, how a card shows that it is one, and whether it
  still takes one of the 5 slots.
- **Cards to play:** cards that the player chooses and plays at the right moment, instead of jokers
  that always work by themselves. Open: when they can be played, such as before the deal or during a
  hand, and how many can be held. Sabotage items could work the same way.

### Shop and economy

- **Pay by performance:** extra Euronen for how a table was played, such as for a blackjack, a win
  streak, or a score far above the target. Unused hands already pay. Show each part after the table,
  so that the player learns what pays.
- **Items that change the shop:** a free respin in the next shop, one more offer, or a discount.

### Trading

The owner wants a way to trade when rich, broke or short of points. Options to try:

- **Sell jokers** in the shop for half their price. The simplest one, and it lets players change
  their plan.
- **Bribe the dealer:** pay Euronen at the table for one more hand or swap. Turns money into a
  chance at points.
- **Loan from the house:** get Euronen now, but the next target is higher. Helps when broke.
- **Trade with other players** in the shop, for multiplayer.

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
