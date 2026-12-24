import { expect, test, type Locator, type Page } from "@playwright/test";
import { applyAction, type Action } from "../src/engine/actions";
import { createPlayerStartingCards, type Card } from "../src/engine/cards";
import { JOKERS } from "../src/engine/content/jokers";
import { evaluateFor, getTableRule, getVisibleDealerCards } from "../src/engine/rules";
import { getBuyError } from "../src/engine/shop";
import { formatCard, formatCash, formatEffect, formatScore } from "../src/ui/format";
import { createInitialState, type GameState, type Participant } from "../src/engine/state";

function advance(state: GameState, action: Action): GameState {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

/** The state after these actions, without the browser. */
function play(seed: string, ...actions: Action[]): GameState {
  return actions.reduce(advance, createInitialState(seed));
}

/** Compares everything the player sees at a table with the engine. */
async function expectTable(page: Page, state: GameState) {
  await expect(page.getByText(`Tisch ${state.tableNumber} von 3`, { exact: true })).toBeVisible();
  await expectCash(page, state);
  await expect(page.getByTestId("score")).toHaveText(`${state.score} / ${state.targetScore}`);
  await expect(page.getByText(`Übrige Hände: ${state.handsLeft}`)).toBeVisible();
  await expect(page.getByText(`Übrige Swaps: ${state.swapsLeft}`)).toBeVisible();
  const rule = getTableRule(state);
  const ruleBox = page.getByRole("region", { name: "Tischregel" });
  await expect(ruleBox).toHaveCount(rule ? 1 : 0);
  if (rule) {
    await expect(ruleBox).toContainText(rule.name);
    await expect(ruleBox).toContainText(rule.description);
  }
  await expectJokers(page, state);
  if (!state.hand) return;
  const { playerCards, dealerCards, outcome } = state.hand;
  if (outcome?.isLostPush) await expectText(page, "Push geht an den Dealer");
  const faceUp = getVisibleDealerCards(state);
  const hiddenCount = dealerCards.length - faceUp.length;
  await expectCards(page, "Deine Hand", playerCards);
  await expectCards(page, "Hand des Dealers", faceUp, hiddenCount);
  const dealerTotal = faceUp.length > 0 ? describeTotal(state, "dealer", faceUp) : "";
  const hidden = hiddenCount > 0 ? "?" : "";
  await expectText(page, `Du: ${describeTotal(state, "player", playerCards)}`);
  await expectText(page, `Dealer: ${[dealerTotal, hidden].filter(Boolean).join(" + ")}`);
}

function describeTotal(state: GameState, who: Participant, cards: readonly Card[]) {
  const { total, isSoft } = evaluateFor(state, who, cards);
  return isSoft && total < 21 ? `${total} (Ass als 11)` : `${total}`;
}

async function expectText(page: Page, text: string) {
  await expect(page.getByText(text, { exact: true })).toBeVisible();
}

/** Expects all owned jokers in order, and at the table what they did in a hand that scored. */
async function expectJokers(page: Page, { jokers, hand, phase }: GameState) {
  const items = page.getByRole("complementary", { name: "Deine Joker" }).getByRole("listitem");
  await expect(items).toHaveCount(jokers.length);
  const outcome = phase === "shop" ? null : hand?.outcome;
  for (const [i, id] of jokers.entries()) {
    await expect(items.nth(i)).toContainText(JOKERS[id].name);
    await expect(items.nth(i)).toContainText(JOKERS[id].description);
    const trigger = outcome?.jokerTriggers.find(({ jokerId }) => jokerId === id);
    if (!trigger) continue;
    const effect = items.nth(i).getByText(formatEffect(trigger.effect), { exact: true });
    await expect(effect).toBeVisible();
    await expect(items.nth(i)).toHaveClass(/joker-triggered/);
  }
  // The effects of the last hand must not stay in the shop.
  if (phase === "shop")
    await expect(page.locator(".joker-effect, .joker-triggered")).toHaveCount(0);
  if (outcome?.score) await expectText(page, formatScore(outcome));
}

async function expectCash(page: Page, { cash }: GameState) {
  await expect(page.getByTestId("cash")).toHaveText(formatCash(cash));
}

/** Expects the given cards, followed by a number of face-down cards. */
async function expectCards(page: Page, hand: string, cards: readonly Card[], hiddenCount = 0) {
  const images = page.getByRole("group", { name: hand }).getByRole("img");
  await expect(images).toHaveCount(cards.length + hiddenCount);
  for (let i = 0; i < hiddenCount; i++) {
    await expect(images.nth(cards.length + i)).toHaveAccessibleName("Verdeckte Karte");
  }
  for (const [i, card] of cards.entries()) {
    await expect(images.nth(i)).toHaveAccessibleName(formatCard(card));
  }
}

const TURN_BUTTONS = { hit: "Hit", stand: "Stand", doubleDown: "Double Down" };

/** Doubles down on 9 to 11, otherwise hits below 17. */
function chooseTurn(state: GameState): keyof typeof TURN_BUTTONS {
  const cards = state.hand?.playerCards ?? [];
  const { total } = evaluateFor(state, "player", cards);
  if (total >= 17) return "stand";
  return cards.length === 2 && total >= 9 && total <= 11 ? "doubleDown" : "hit";
}

/** Plays until no more hand can be dealt. The engine plays along, and both must always agree. */
async function playTable(page: Page, start: GameState, pressed: Set<string>): Promise<GameState> {
  let state = start;
  while (state.phase === "waitingForDeal" || state.phase === "playerTurn") {
    const type = state.phase === "waitingForDeal" ? "deal" : chooseTurn(state);
    await page
      .getByRole("button", {
        name: type === "deal" ? "Deal" : TURN_BUTTONS[type],
        exact: true,
      })
      .click();
    state = advance(state, { type });
    pressed.add(type);
    await expectTable(page, state);
  }
  return state;
}

/** Opens a game whose timers only run through `page.clock.runFor`. */
async function openPaused(page: Page, seed: string) {
  await page.clock.install({ time: 0 });
  await page.goto(`/?seed=${seed}`);
  await expect(page.getByRole("button", { name: "Deal" })).toBeEnabled();
  await page.clock.pauseAt(60_000);
}

let errors: string[];

test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

function cardLabels(cards: readonly Card[], ending = "") {
  return cards.map((card) => formatCard(card) + ending);
}

async function accessibleNames(cards: Locator) {
  return cards.evaluateAll((all) => all.map((card) => card.getAttribute("aria-label")));
}

async function expectPayout(page: Page, { handsLeft }: GameState) {
  const text =
    handsLeft > 0
      ? `Auszahlung: 4 Euronen + ${formatCash(handsLeft)} für ungenutzte Hände`
      : "Auszahlung: 4 Euronen";
  await expect(page.getByText(text, { exact: true })).toBeVisible();
}

/** Compares the offers with the engine. */
async function expectOffers(page: Page, { cash, jokerOffers }: GameState) {
  const slots = page.getByRole("list", { name: "Joker im Angebot" }).getByRole("listitem");
  await expect(slots).toHaveCount(jokerOffers.length);
  for (const [i, id] of jokerOffers.entries()) {
    if (!id) {
      await expect(slots.nth(i)).toHaveText("Gekauft");
      continue;
    }
    const { name, description, price } = JOKERS[id];
    await expect(slots.nth(i)).toContainText(name);
    await expect(slots.nth(i)).toContainText(description);
    const button = slots
      .nth(i)
      .getByRole("button", { name: `${name} für ${price} Euronen kaufen` });
    await expect(button).toBeEnabled({ enabled: cash >= price });
    await expect(slots.nth(i).getByText(/^Dir fehl/)).toHaveCount(cash >= price ? 0 : 1);
  }
}

/** Buys the first joker it can afford, respins, removes a spade and goes to the next table. */
async function visitShop(page: Page, cleared: GameState, rank: string): Promise<GameState> {
  await page.getByRole("button", { name: "Zum Shop" }).click();
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  let state = advance(cleared, { type: "enterShop" });
  await expectCash(page, state);
  await expectOffers(page, state);
  const nextRule = getTableRule(state, state.tableNumber + 1);
  if (!nextRule) throw new Error("Only the first table has no rule");
  await expect(
    page.getByText(`Tischregel ${nextRule.name}: ${nextRule.description}`),
  ).toBeVisible();

  const jokerId = state.jokerOffers.find((id) => id && getBuyError(state, id) === null);
  if (!jokerId) throw new Error("Pick a seed with enough cash for a joker");
  const { name, price } = JOKERS[jokerId];
  await page.getByRole("button", { name: `${name} für ${price} Euronen kaufen` }).click();
  state = advance(state, { type: "buyJoker", jokerId });
  await expectCash(page, state);
  await expectOffers(page, state);
  await expectJokers(page, state);

  const respin = page.getByRole("button", { name: "Neue Joker für 2 Euronen" });
  await respin.click();
  state = advance(state, { type: "respin" });
  await expect(page.getByText("Du hast bei diesem Besuch schon neue Joker geholt.")).toBeVisible();
  await expect(respin).toBeDisabled();
  await expectCash(page, state);
  await expectOffers(page, state);

  // The starting cards are already sorted by suit and rank.
  const shop = page.getByRole("region", { name: "Shop" });
  expect(await accessibleNames(shop.getByRole("button", { name: /auswählen$/ }))).toEqual(
    cardLabels(state.ownedCards, " auswählen"),
  );
  await expect(page.getByRole("button", { name: "Wähle eine Karte zum Entfernen" })).toBeDisabled();
  await shop.getByRole("button", { name: `Pik ${rank} auswählen` }).click();
  await page.getByRole("button", { name: `Pik ${rank} für 3 Euronen entfernen` }).click();
  state = advance(state, { type: "removeCard", cardId: `player-spades-${rank}` });

  await expect(
    page.getByText("Du hast bei diesem Besuch schon eine Karte entfernt."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /(auswählen|[Ee]ntfernen)$/ })).toHaveCount(0);
  await expectCash(page, state);
  expect(await accessibleNames(shop.getByRole("img"))).toEqual(cardLabels(state.ownedCards));

  state = advance(state, { type: "leaveShop" });
  await page
    .getByRole("button", {
      name: `Weiter zu Tisch ${state.tableNumber} (Ziel: ${state.targetScore})`,
    })
    .click();
  await expectTable(page, state);
  return state;
}

async function expectNewRun(page: Page) {
  await page.getByRole("button", { name: "Neuer Run" }).click();
  await expect(page.getByText("Tisch 1 von 3")).toBeVisible();
  await expect(page.getByTestId("score")).toHaveText("0 / 35");
  await expect(page.getByTestId("cash")).toHaveText("4 Euronen");
  await expect(page.getByRole("button", { name: "Deal" })).toBeEnabled();
}

test("wins a whole run with jokers, Plain Faces and House Edge", async ({ page }) => {
  const seed = "joker-26082";
  await page.goto(`/?seed=${seed}`);
  await expect(page.locator("canvas")).toBeVisible();
  const pressed = new Set<string>();
  let state = createInitialState(seed);
  expect(state.tableRules).toEqual([null, "plainFaces", "houseEdge"]);

  await expect(page.getByRole("region", { name: "Tischregel" })).toHaveCount(0);
  for (const rank of ["5", "6"]) {
    state = await playTable(page, state, pressed);
    await expect(page.getByRole("heading", { name: "Tisch geschafft" })).toBeVisible();
    await expectPayout(page, state);
    state = await visitShop(page, state, rank);
  }
  state = await playTable(page, state, pressed);

  // This run also loses a push to House Edge on the way.
  expect(state.phase).toBe("runWon");
  expect(state.jokers).toEqual(["highRoller", "hotStreak"]);
  expect(state.ownedCards).toHaveLength(createPlayerStartingCards().length - 2);
  expect([...pressed].sort()).toEqual(["deal", "doubleDown", "hit", "stand"]);
  await expect(page.getByRole("heading", { name: "Run gewonnen" })).toBeVisible();
  await expect(page.getByText("Du hast alle 3 Tische geschafft.")).toBeVisible();
  await expectPayout(page, state);
  await expect(page.getByRole("button", { name: "Zum Shop" })).toHaveCount(0);
  await expectNewRun(page);
  await expect(page.getByRole("complementary", { name: "Deine Joker" })).toHaveCount(0);
});

test("loses a run at the second table with Blind Dealer", async ({ page }) => {
  const seed = "joker-13417";
  await page.goto(`/?seed=${seed}`);
  const pressed = new Set<string>();
  const cleared = await playTable(page, createInitialState(seed), pressed);
  const second = await visitShop(page, cleared, "5");
  expect(second.tableRules[1]).toBe("blindDealer");
  const lost = await playTable(page, second, pressed);

  expect(lost.phase).toBe("runLost");
  await expect(page.getByRole("heading", { name: "Das Haus gewinnt" })).toBeVisible();
  await expect(
    page.getByText(`Du bist bis Tisch 2 von 3 gekommen. ${lost.score} von 75 Punkten`),
  ).toBeVisible();
  await expect(page.getByText("Auszahlung")).toHaveCount(0);
  await expectNewRun(page);
});

test("buys the second offer first, then the first one", async ({ page }) => {
  // The opening natural clears the table, which leaves enough cash for both jokers.
  const seed = "shop-2";
  await page.goto(`/?seed=${seed}`);
  await page.getByRole("button", { name: "Deal" }).click();
  await page.getByRole("button", { name: "Zum Shop" }).click();
  let state = play(seed, { type: "deal" }, { type: "enterShop" });
  expect(state.jokerOffers).toEqual(["luckySeven", "safetyNet"]);
  await expectOffers(page, state);

  for (const jokerId of ["safetyNet", "luckySeven"] as const) {
    await page.getByRole("button", { name: `${JOKERS[jokerId].name} für` }).click();
    state = advance(state, { type: "buyJoker", jokerId });
    await expectCash(page, state);
    await expectOffers(page, state);
    await expectJokers(page, state);
  }

  await expect(page.getByRole("button", { name: "Neue Joker für 2 Euronen" })).toBeDisabled();
  await expect(page.getByText("Dir fehlt 1 Eurone.")).toBeVisible();

  // In a low window the shop scrolls, but the cash has to stay in view.
  await page.setViewportSize({ width: 1366, height: 240 });
  await page.getByRole("region", { name: "Shop" }).evaluate((shop) => {
    shop.scrollTop = shop.scrollHeight;
    if (shop.scrollTop === 0) throw new Error("The shop does not scroll at this size");
  });
  await expect(page.locator(".shop .cash")).toBeInViewport({ ratio: 1 });
});

/** The lower edge of the left one of two held cards, as a share of the window. */
const FIRST_HELD_CARD = { x: 0.455, y: 0.955 };

for (const place of ["with a button", "in the hand"]) {
  test(`swaps the card chosen ${place}`, async ({ page }) => {
    const seed = "swap-1";
    let state = advance(createInitialState(seed), { type: "deal" });
    const card = state.hand?.playerCards[0];
    if (state.phase !== "playerTurn" || !card) throw new Error("Pick a seed without an opening 21");
    state = advance(state, { type: "swap", cardId: card.id });

    await page.goto(`/?seed=${seed}`);
    await page.getByRole("button", { name: "Deal" }).click();
    await page.getByRole("button", { name: "Swap (2)" }).click();
    const button = page.getByRole("button", { name: `${formatCard(card)} tauschen` });
    if (place === "in the hand") {
      await expect(button).toBeVisible();
      const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
      const position = [width * FIRST_HELD_CARD.x, height * FIRST_HELD_CARD.y] as const;
      // The scene loads later than the buttons, so try until it reacts.
      await expect(async () => {
        await page.mouse.move(...position);
        // The card rises below the pointer and still has to be under it.
        await page.waitForTimeout(300);
        await page.mouse.click(...position);
        await expect(button).toHaveCount(0, { timeout: 500 });
      }).toPass();
    } else {
      await button.click();
    }

    await expectTable(page, state);
  });
}

test("a swap works with the keyboard and keeps the focus", async ({ page }) => {
  await page.goto("/?seed=swap-1");
  await page.getByRole("button", { name: "Deal" }).click();
  const swap = page.getByRole("button", { name: "Swap (2)" });
  const firstCard = page.getByRole("button", { name: /tauschen$/ }).first();
  await swap.press("Enter");
  await expect(firstCard).toBeFocused();
  await page.getByRole("button", { name: "Abbrechen" }).press("Enter");
  await expect(swap).toBeFocused();
  await swap.press("Enter");
  await firstCard.press("Enter");
  await expect(page.getByText("Übrige Swaps: 1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Hit", exact: true })).toBeFocused();
});

test("a double click on Deal does not press the button that follows", async ({ page }) => {
  const state = advance(createInitialState("swap-1"), { type: "deal" });
  await openPaused(page, "swap-1");
  // The turn buttons appear in the same place, so the second click has to hit the position.
  const box = await page.getByRole("button", { name: "Deal" }).boundingBox();
  if (!box) throw new Error("Deal is not visible");
  const center = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.click(...center);
  await expectCards(page, "Deine Hand", state.hand?.playerCards ?? []);
  await page.clock.runFor(200);
  await page.mouse.click(...center);
  await page.clock.runFor(1000);
  await expect(page.getByRole("button", { name: "Hit", exact: true })).toBeEnabled();
  await expectTable(page, state);
});

test("keyboard focus moves on to the next button", async ({ page }) => {
  await page.goto("/?seed=swap-1");
  await page.getByRole("button", { name: "Deal" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Hit", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Stand" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Deal" })).toBeFocused();
});

test("holding Enter presses a button only once", async ({ page }) => {
  const state = advance(createInitialState("swap-1"), { type: "deal" });
  await openPaused(page, "swap-1");
  await page.getByRole("button", { name: "Deal" }).focus();
  // Without an "up" in between, every further "down" counts as a key repeat.
  await page.keyboard.down("Enter");
  await page.clock.runFor(1000);
  await expect(page.getByRole("button", { name: "Hit", exact: true })).toBeFocused();
  await page.keyboard.down("Enter");
  await page.clock.runFor(1000);
  await expectTable(page, state);
  await page.keyboard.up("Enter");
});

test("keyboard focus moves through the shop to the next table", async ({ page }) => {
  // This seed clears the first table with an opening blackjack.
  await page.goto("/?seed=motion-1");
  const { jokerOffers } = play("motion-1", { type: "deal" }, { type: "enterShop" });
  const [first, second] = jokerOffers.map((id) => id && JOKERS[id].name);
  await page.getByRole("button", { name: "Deal" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Zum Shop" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: `${first} für` })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: `${second} für` })).toBeFocused();
  await page.getByRole("button", { name: "Pik A auswählen" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Pik A für 3 Euronen entfernen" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Pik A für 3 Euronen entfernen" })).toHaveCount(0);
  await page.getByRole("button", { name: "Weiter zu Tisch 2 (Ziel: 75)" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Deal" })).toBeFocused();
});

test("focus outside the game is left alone", async ({ page }) => {
  await page.goto("/?seed=swap-1");
  await page.getByRole("button", { name: "Deal" }).click();
  await page.locator("summary").focus();
  await expect(page.getByRole("button", { name: "Hit", exact: true })).toBeEnabled();
  await expect(page.locator("summary")).toBeFocused();
});

// The clock is paused, so each step shows one moment of the playback.
test.describe("with animations", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  // CI draws every animated picture without a GPU, which takes long.
  test.describe.configure({ timeout: 90_000 });

  const EVENT_PAUSE_MS = 380;

  test("one click on the lower edge of a raised card swaps it", async ({ page }) => {
    await page.goto("/?seed=swap-1");
    await page.getByRole("button", { name: "Deal" }).click();
    await page.getByRole("button", { name: "Swap (2)" }).click();
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    await page.mouse.move(width * FIRST_HELD_CARD.x, height * FIRST_HELD_CARD.y);
    // Time for the scene to load, the camera to turn and the card to rise.
    await page.waitForTimeout(3000);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByText("Übrige Swaps: 1")).toBeVisible();
  });

  test("blocks controls and hides the result until playback ends", async ({ page }) => {
    // Stand wins against three dealer cards: reveal, draw, bust or compare, result.
    const seed = "motion-0";
    const dealt = advance(createInitialState(seed), { type: "deal" });
    const finished = advance(dealt, { type: "stand" });
    expect(finished).toMatchObject({ phase: "waitingForDeal", score: 15 });
    expect(finished.hand?.dealerCards).toHaveLength(3);
    await openPaused(page, seed);
    const deal = page.getByRole("button", { name: "Deal" });
    const hit = page.getByRole("button", { name: "Hit", exact: true });
    const cards = page.getByRole("group", { name: "Deine Hand" }).getByRole("img");

    await deal.click();
    await expect(deal).toBeDisabled();
    await expect(cards).toHaveCount(1);
    await expect(page.getByText("Übrige Hände: 5")).toBeVisible();
    await page.clock.runFor(3 * EVENT_PAUSE_MS);
    await expect(cards).toHaveCount(2);
    await expect(deal).toBeDisabled();
    await expect(hit).toHaveCount(0);
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expect(hit).toBeEnabled();
    await expectTable(page, dealt);

    await page.getByRole("button", { name: "Stand" }).click();
    for (let shownEvents = 1; shownEvents <= 2; shownEvents++) {
      await expect(hit).toBeDisabled();
      await expect(deal).toHaveCount(0);
      await expect(page.getByTestId("score")).toHaveText("0 / 35");
      await page.clock.runFor(EVENT_PAUSE_MS);
    }
    await expect(page.getByTestId("score")).toHaveText("15 / 35");
    await expect(hit).toBeDisabled();
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expect(deal).toBeEnabled();
    await expectTable(page, finished);
  });

  test("an opening blackjack that clears the table is not given away", async ({ page }) => {
    const seed = "motion-1";
    const cleared = advance(createInitialState(seed), { type: "deal" });
    expect(cleared.phase).toBe("tableCleared");
    await openPaused(page, seed);
    const deal = page.getByRole("button", { name: "Deal" });
    const title = page.getByRole("heading", { name: "Tisch geschafft" });

    await deal.click();
    // Four cards and the hole card.
    for (let shownEvents = 1; shownEvents <= 5; shownEvents++) {
      await expect(deal).toBeDisabled();
      await expect(title).toHaveCount(0);
      await expect(page.getByTestId("score")).toHaveText("0 / 35");
      await page.clock.runFor(EVENT_PAUSE_MS);
    }
    await expect(page.getByTestId("score")).toHaveText("62 / 35");
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expect(title).toBeVisible();
    await expectTable(page, cleared);
  });

  test("Blind Dealer and a joker show nothing before their time", async ({ page }) => {
    // Clears table 1 with an opening blackjack. Then Lucky Seven wins the first blind hand on 12,
    // after the dealer has drawn a third card.
    const seed = "joker-291";
    const dealt = play(
      seed,
      { type: "deal" },
      { type: "enterShop" },
      { type: "buyJoker", jokerId: "luckySeven" },
      { type: "leaveShop" },
      { type: "deal" },
    );
    const finished = advance(dealt, { type: "stand" });
    expect(dealt.tableRules[1]).toBe("blindDealer");
    expect(finished.hand?.dealerCards).toHaveLength(3);
    const dealer = page.getByRole("group", { name: "Hand des Dealers" });
    const joker = page.getByRole("listitem").filter({ hasText: "Lucky Seven" });
    // The description contains the same words, so match the whole text.
    const effect = joker.getByText("+3 Mult", { exact: true });
    // Software rendering is slow, so let no more time pass than the events need.
    const press = async (name: string, eventCount: number) => {
      await page.getByRole("button", { name }).click();
      await page.clock.runFor(eventCount * EVENT_PAUSE_MS);
    };

    await openPaused(page, seed);
    await press("Deal", 7);
    await press("Zum Shop", 1);
    await press("Lucky Seven für 5 Euronen kaufen", 1);
    await press("Weiter zu Tisch 2", 1);
    await press("Deal", 4);
    await expectTable(page, dealt);
    await expect(dealer.getByText("Dealer: ?", { exact: true })).toBeVisible();
    const html = await dealer.innerHTML();
    for (const card of dealt.hand?.dealerCards ?? []) expect(html).not.toContain(formatCard(card));

    await page.getByRole("button", { name: "Stand" }).click();
    // Two cards are revealed one by one, then the dealer draws.
    for (const hiddenCount of [1, 0, 0]) {
      await expect(dealer.getByRole("img", { name: "Verdeckte Karte" })).toHaveCount(hiddenCount);
      await expect(effect).toHaveCount(0);
      await expect(page.getByTestId("score")).toHaveText("0 / 75");
      await page.clock.runFor(EVENT_PAUSE_MS);
    }
    await expect(effect).toBeVisible();
    await expect(page.getByText("Gewonnen")).toHaveCount(0);
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expect(page.getByText("12 Chips × 4 (Lucky Seven +3) = +48")).toBeVisible();
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expectTable(page, finished);
  });
});
