# Game Design

Status: draft for the vertical slice. Every number here is a
first guess, to be tuned after playtesting.

## Pitch

A blackjack roguelike. You move from table to table in a dim back room. Every table bends the
rules, and you bend them back with jokers and a deck you shape yourself. Solo first, then
competitive multiplayer with friends.

## Pillars

1. **Still blackjack.** Anyone who knows "get close to 21" can play the first hand.
2. **Break the rules.** Jokers and table rules change how blackjack works, not only the numbers.
3. **No two runs alike.** Everything random comes from a seed.
4. **Cozy tension.** A warm light over the table, darkness around it.

## Terms

Use these words in code, docs and UI.

| Term | Meaning |
|---|---|
| Run | One full playthrough: a sequence of tables |
| Table | One stage, with a target score and a limited number of hands |
| Hand | One round of blackjack against the dealer |
| Table rule | The modifier active at a table |
| Boss table | The last table of a run, with a harsher rule |
| Joker | A passive item owned by the player |
| Swap | Replacing one of your cards during a hand |
| Euronen | The currency. Singular: Eurone |

### German game text

Normal sentences are in German. Blackjack terms and the names of jokers and table rules are in
English, also inside a German sentence.

| Shown in English | Shown in German |
|---|---|
| Deal, Hit, Stand, Double Down, Swap | Table: Tisch, hand: Hand, table rule: Tischregel |
| Push, Bust, Blackjack | Win: Gewonnen, dealer wins: Dealer gewinnt |
| Run, Dealer, Joker, Shop, Chips, Mult | Suits: Pik, Herz, Karo, Kreuz |
| All joker and table rule names | Descriptions, prompts and help |

Card ranks stay J, Q, K, A.

## Core loop

1. Sit down at a table. Its rule and target score are shown before the first hand.
2. Play up to 5 hands. Winning hands add to the table score.
3. Reach the target: earn cash and visit the shop. Run out of hands first: the run ends.
4. Clear the boss table to win the run.

## Playing a hand

- The player and the dealer get two cards each, dealt in turns starting with the player. The
  dealer's second card, the hole card, is face down.
- Number cards count face value, face cards 10, aces 1 or 11.
- Player actions:
  - **Hit**: draw a card.
  - **Stand**: end your turn.
  - **Double down**: only with two cards. Draw exactly one card, then stand. Mult x2 on a win.
  - **Swap**: discard one of your cards and draw a replacement. 2 swaps per table. Not
    available after a bust. The new card takes the old card's place and can bust the hand. The
    replacement is drawn before the old card is discarded, so a swap never returns the same card. A
    two-card hand can still double down after a swap.
- Going over 21 is a bust and ends the hand at once. Reaching 21 stands automatically, also in
  the opening hand and after a swap.
- The hole card is revealed when the player's turn ends. There is no earlier check for a dealer
  natural.
- The dealer draws to 16 and stands on every 17, soft 17 included. After a player bust or a
  player natural, the dealer only reveals the hole card and draws nothing.
- A natural blackjack is an ace plus a 10-value card in the opening two cards. It beats any
  other 21, for the player and the dealer. Two naturals are a push. A swap means the hand is no
  longer a natural.
- After a hand, all its cards go to their owners' discard piles.
- The table is cleared as soon as the target is reached, even with hands left. It is lost when no
  hands are left and the target is not reached.
- Table rules and jokers can change these rules, see [Vertical slice content](#vertical-slice-content).
- Split and insurance are not in the slice.

## Scoring

`hand score = chips x mult`, rounded down

| Result | Chips | Base mult |
|---|---|---|
| Win | Hand total | 1 |
| Win with exactly 21 | Hand total + 10 | 1 |
| Win with a natural blackjack | Hand total + 10 | 2 |
| Push | Hand total | 0.5 |
| Loss or bust | 0 | 0 |

The 10 extra chips apply to wins only, so a push with 21 scores 10. Double down does not change a
push or a loss.

Order of evaluation: base values, then joker `+chips`, then joker `+mult`, then all `x mult`
effects (including double down). Jokers resolve left to right within each step, in the order of
purchase. Joker bonuses apply to wins only.

## Decks

- The player owns a personal deck that persists for the run. It starts with **26 cards**
  (spades and hearts), so adding or removing a single card is noticeable.
- The dealer draws from a separate standard 52-card deck that the player cannot change.
- Both decks are reshuffled at the start of each table, from all cards the player owns and all 52
  dealer cards. If a deck runs out during a table, its
  discard pile is shuffled back in.

## Economy

- Start with 4 Euronen. Clearing a table pays 4 Euronen, plus 1 Euronen per unused hand. An unused hand is one that
  was not dealt. The last table pays as well, although no shop follows it.
- The shop opens after every table except the last one.
- The shop offers 2 jokers and 1 deck service. Up to 5 jokers can be held.
- The two offers are different jokers that the player does not own. Buying one empties its slot. If
  fewer jokers are left, the shop offers fewer.
- **Respin:** once per shop visit, the player can pay 2 Euronen to replace the joker offers. Both
  slots are filled again, a bought one included. Offers from before the respin come back only if
  there are not enough other jokers. If there is no other joker at all, a respin is not possible.
- Cash is fictional. There is no real money and there are no purchases, ever.

## Vertical slice content

**Run:** 3 tables with targets 40, 75 and 130. Table 1 has no rule, table 2 draws a random
rule, table 3 is the boss. All rules are fixed when the run starts, and the shop shows the rule of
the next table.

**Jokers**

| Name | Price | Effect |
|---|---|---|
| Safety Net | 6 Euronen | You bust above 23 instead of 21. Totals of 22 and 23 count as 21 against the dealer, but score their full chips |
| Lucky Seven | 5 Euronen | +3 mult for each 7 in a winning hand |
| Full Grip | 5 Euronen | +5 mult if you win with five or more cards |
| Hot Streak | 5 Euronen | +1 mult for each previous consecutive win at this table |
| High Roller | 4 Euronen | Double down gives mult x3 instead of x2 |

- **Safety Net:** the turn still ends at 21 or more, and an ace counts as 11 only up to 21. 22 and 23
  never count as a natural and do not get the 10 extra chips. A push with them scores half of the
  full chips.
- **Lucky Seven** counts the final hand, after any swaps.
- **Hot Streak:** a push, a loss or a new table resets the streak.
- **Double down with High Roller:** x3 takes the place of x2, it does not come on top.

**Table rules**

| Name | Type | Effect |
|---|---|---|
| Plain Faces | Normal | Face cards count 5, for you and the dealer |
| Blind Dealer | Normal | Both dealer cards stay face down until you stand |
| House Edge | Boss | The dealer draws to 17 and wins every push |

- **Plain Faces:** an ace with a face card is 16 and no natural. An ace with a 10 still is one.
- **Blind Dealer:** both cards are revealed as soon as the player's turn ends, also after a bust. Until
  then, their total is not shown either.
- **House Edge:** the dealer stands on 18 or more, soft hands included. A lost push scores nothing.
  Winning every push includes natural against natural.

**Shop service:** remove one card from your deck for 3 Euronen. The deck cannot go below 15 cards.
It can be used once per shop visit and cannot be undone.

## Look and feel

- **Platform:** laptop and desktop browsers with mouse and keyboard. Phones are not a target.
- **Setting:** a darkened room with one warm lamp above the table. The edges fall into shadow.
  The mood is cozy with a slight unease, never horror.
- **Dither:** the look of Buckshot Roulette is the main reference, see below. Clearly visible, but
  comfortable for long sessions.
- **Not low-poly:** smooth geometry and proper lighting. The retro feel comes from
  post-processing, not from crude models. No vertex wobble or texture warping.
- **One look for everything:** the big pixels and the dither apply to the whole game, so also to
  cards, text and buttons. Nothing looks like a web page on top of a 3D scene.
- **Readability wins:** card ranks, suits and numbers must be readable at a glance. Make them larger
  before reducing the effect.
- **Settings:** none so far. The dither has one fixed strength that the owner chose. Reduced motion
  follows the setting of the operating system and also keeps the camera still.
- All names, art, audio and text are original. Balatro inspires the structure only.

### Style reference: Buckshot Roulette

The owner wants the dither effect to look like the one in Buckshot Roulette. It is a reference for
the style only: no assets, characters, props or layouts are copied.

What makes that look:

- The 3D scene is rendered at a low resolution and scaled up without smoothing, so single pixels
  are visible.
- A fine dither pattern replaces smooth color gradients, most visible in shadows and on surfaces.
- Few, muted colors: brown, dark red, olive and bone. Small glowing accents stand out against them.
- The background sinks into black. Only what is close to the lamp can be seen.
- Players are little more than a face or mask and a pair of hands that come out of the dark. This
  also keeps our dummy characters simple.
- A wide view from the seat, close to a table full of objects.

What stays different in Overdraw: a warm lamp and a cozy mood instead of horror, a card table
instead of weapons, and cards that are always easy to read.

### Table

The reference is an old saloon blackjack table, seen from behind the player's seat.

- Half-round table: the dealer on the straight side, 4 seats along the curve
- Worn dark red felt, a wooden rim, and curved lettering in English printed on the felt
- A marked circle in front of each seat, chip stacks and a wooden chip tray
- A dealer who stays partly in shadow, so that hands and cards draw the attention
- Solo play uses one seat, the second from the left. The other three stay empty until multiplayer.

### Camera, characters and cards

- **Camera:** seen from the player's seat and pointed at the cards. The player can look a little to
  the sides, toward the other seats, but cannot turn around. The view follows the pointer: hardly
  near the center and over the interface, and fully only at the left and right edge, halfway up.
- **Own cards** float at the bottom of the screen, as if the player sat at the table and held them,
  but without visible hands or arms. They move a tiny bit up and down and tilt a little, just enough
  not to look static. They follow the view when the player looks at the interface, but only up to a
  limit. Whoever looks further away leaves them behind at the table until they turn back. With
  reduced motion they stay still.
- **Dealer's cards** come from a deck next to the dealer. They slide off the deck and then lie flat
  on the table, turned to the player. The player's own deck lies next to their seat.
- **Characters:** the dealer and the players start as simple dummies that are easy to replace. The
  owner may make the final models in Blender.
- **Card art:** pixel art with dither. Not a copy of a classic poker deck, but a mix of familiar
  and custom cards. Ranks and suits stay readable. Every rank has its own picture that goes with the
  number: 2 daggers, 3 candles, a moth with 4 wings, a hand with 5 fingers, a cylinder with 6
  chambers, a star with 7 points, a snake shaped like an 8, a cat with 9 lives, 10 coins, a jester, a
  masked queen and a dead king. The ace shows its suit with an eye. The dealer's cards lie flat and
  far away, so they only show a large rank and the suit.

### Home screen and pause

- **Home screen:** the title Overdraw and one button, "Deal". Behind it are the empty table and a few
  random floating cards, dimmed and slightly out of focus, so that the menu gets the attention.
- **Pause:** Escape or the button at the top right opens it over the game, which is dimmed and out of
  focus in the same way. Cards that are being dealt wait until it is closed. "Weitermachen" or Escape closes it.
- **Leaving:** "Spiel verlassen" asks "Bist du sicher?" first, because the run is lost. It then leads
  to the home screen.

### Interface

- **Part of the game world:** the interface has its own character. Show things as objects where
  possible, such as cards, chips, coins and signs, instead of lines of plain text.
- **Small and at the edges:** the table fills the screen, not the interface.
- **Score, bottom left:** a wooden counter with glowing digits, and the target below it.
- **Player list, for multiplayer:** one row per player with the name, the main value and a short
  status such as "Thinking...". No portraits. Which value matters most is decided then.
- **Hands and swaps left** have to be clear at a glance. The first playtest found the plain text
  hard to follow, so show them as symbols, such as a row of small cards that gets used up.
- **Cash in the shop** is large and close to the offers.
- **Actions and prompt, bottom right:** signs to click, and one short line above them that says what
  the player can do now. A card to swap can be clicked in the hand or next to the signs.
- **Totals** stand next to the cards. An ace that can still count 1 or 11 shows both, such as 7/17.
- **Table rule:** a red neon sign at the top.
- **Main font:** a slanted, chunky pixel serif with a hard shadow, like the text of a 90s PC or
  console game. It needs a license that allows use on the web. If it is hard to read in small
  sizes, use an upright pixel font from the same style there.

### Announcements

Important moments appear as red text in the main font, in the center of the screen. Two sizes:

| Size | Used for | Look |
|---|---|---|
| Small | Joker triggers, 21, bust | A short red line that does not block input |
| Full screen | Boss table, natural blackjack, sabotage | The same words repeated in dim gray across a black screen, with a red glow at the edges and the red line in the center |

Full-screen announcements stay rare, last about a second and can be skipped. There is no fast
flashing, and reduced motion replaces them with the small version.

## Balance goals

First draft, to be corrected by playtests. `pnpm balance` measures them with two bots: a beginner who
hits below 17, and an expert who plays the odds. Both buy whatever they can afford.

| Goal | Range |
|---|---|
| Runs won by the beginner | 5 to 15 % |
| Runs won by the expert | 35 to 55 % |
| First table cleared by the beginner | at least 70 % |
| Any later table cleared by experts who got there | 60 to 80 % |
| Gain from owning one joker for the whole run | 5 to 20 points |
| Runs won with any two jokers from the start | at most 60 % |
| Gain from every shop service, compared with leaving it out | at least 2 points |

## Playtest notes

**2026-12-24, single table and run without jokers**

- The basics work, but it feels like normal blackjack.
- Several busts in a row were not frustrating.
- Moving from table to table feels like progress, but only slightly.
- Card removal was ignored. Without jokers there is no reason to shape the deck.
- Hands left and swaps left are not clear enough.

**2026-12-24, run with jokers, table rules and shop**

- It is getting more fun and heads in the right direction. The look and assets should add a lot.
- Hot Streak, High Roller and Safety Net clearly make a difference.
- The balance of cash and shop can be felt. More can be said once there is more content.
- It is clear why a hand scores what it does.
- The cash in the shop was too small and too far from the offers.
- Some jokers should be used up instead of staying for the whole run, see the backlog in
  `docs/roadmap.md`.

## Questions for the first playtest

- Does a single hand feel good without any joker?
- Is there a real decision in most hands, or is the right move obvious?
- Do swaps make the game more interesting, or just easier?
- Are 5 hands per table too few or too many?
- Is the dither pleasant after 20 minutes?
