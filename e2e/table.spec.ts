import { expect, test, type Locator, type Page } from "@playwright/test";
import { applyAction, type Action } from "../src/engine/actions";
import { createPlayerStartingCards, type Card } from "../src/engine/cards";
import { evaluateFor, getVisibleDealerCards } from "../src/engine/rules";
import { formatCard, formatCash } from "../src/ui/format";
import { createInitialState, type GameState, type Participant } from "../src/engine/state";

function advance(state: GameState, action: Action): GameState {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

/** Compares everything the player sees at a table with the engine. */
async function expectTable(page: Page, state: GameState) {
  await expect(page.getByText(`Tisch ${state.tableNumber} von 3`)).toBeVisible();
  await expectCash(page, state);
  await expect(page.getByTestId("score")).toHaveText(`${state.score} / ${state.targetScore}`);
  await expect(page.getByText(`Übrige Hände: ${state.handsLeft}`)).toBeVisible();
  await expect(page.getByText(`Übrige Tausche: ${state.swapsLeft}`)).toBeVisible();
  if (!state.hand) return;
  const { playerCards, dealerCards } = state.hand;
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

const TURN_BUTTONS = { hit: "Karte", stand: "Halten", doubleDown: "Verdoppeln" };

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
        name: type === "deal" ? "Austeilen" : TURN_BUTTONS[type],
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
  await expect(page.getByRole("button", { name: "Austeilen" })).toBeEnabled();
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

/** Goes from a cleared table through the shop, removing one spade, to the next table. */
async function visitShop(page: Page, cleared: GameState, rank: string): Promise<GameState> {
  await page.getByRole("button", { name: "Zum Shop" }).click();
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  let state = advance(cleared, { type: "enterShop" });
  await expectCash(page, state);

  // The starting cards are already sorted by suit and rank.
  const deck = page.getByRole("region", { name: "Shop" });
  expect(await accessibleNames(deck.getByRole("button"))).toEqual(
    cardLabels(state.ownedCards, " auswählen"),
  );
  await expect(page.getByRole("button", { name: "Wähle eine Karte zum Entfernen" })).toBeDisabled();
  await deck.getByRole("button", { name: `Pik ${rank} auswählen` }).click();
  await page.getByRole("button", { name: `Pik ${rank} für 3 Euronen entfernen` }).click();
  state = advance(state, { type: "removeCard", cardId: `player-spades-${rank}` });

  await expect(
    page.getByText("Du hast bei diesem Besuch schon eine Karte entfernt."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /(auswählen|[Ee]ntfernen)$/ })).toHaveCount(0);
  await expectCash(page, state);
  expect(await accessibleNames(deck.getByRole("img"))).toEqual(cardLabels(state.ownedCards));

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
  await expect(page.getByTestId("score")).toHaveText("0 / 40");
  await expect(page.getByTestId("cash")).toHaveText("4 Euronen");
  await expect(page.getByRole("button", { name: "Austeilen" })).toBeEnabled();
}

test("wins a whole run", async ({ page }) => {
  await page.goto("/?seed=run-21757");
  await expect(page.locator("canvas")).toBeVisible();
  const pressed = new Set<string>();
  let state = createInitialState("run-21757");

  for (const rank of ["5", "6"]) {
    state = await playTable(page, state, pressed);
    await expect(page.getByRole("heading", { name: "Tisch geschafft" })).toBeVisible();
    await expectPayout(page, state);
    state = await visitShop(page, state, rank);
  }
  state = await playTable(page, state, pressed);

  expect(state.phase).toBe("runWon");
  expect(state.ownedCards).toHaveLength(createPlayerStartingCards().length - 2);
  expect([...pressed].sort()).toEqual(["deal", "doubleDown", "hit", "stand"]);
  await expect(page.getByRole("heading", { name: "Run gewonnen" })).toBeVisible();
  await expect(page.getByText("Du hast alle 3 Tische geschafft.")).toBeVisible();
  await expectPayout(page, state);
  await expect(page.getByRole("button", { name: "Zum Shop" })).toHaveCount(0);
  await expectNewRun(page);
});

test("loses a run at the second table", async ({ page }) => {
  await page.goto("/?seed=run-18569");
  const pressed = new Set<string>();
  const cleared = await playTable(page, createInitialState("run-18569"), pressed);
  const lost = await playTable(page, await visitShop(page, cleared, "5"), pressed);

  expect(lost.phase).toBe("runLost");
  await expect(page.getByRole("heading", { name: "Das Haus gewinnt" })).toBeVisible();
  await expect(
    page.getByText(`Du bist bis Tisch 2 von 3 gekommen. ${lost.score} von 75 Punkten`),
  ).toBeVisible();
  await expect(page.getByText("Auszahlung")).toHaveCount(0);
  await expectNewRun(page);
});

test("swaps the chosen card", async ({ page }) => {
  const seed = "swap-1";
  let state = advance(createInitialState(seed), { type: "deal" });
  const card = state.hand?.playerCards[0];
  if (state.phase !== "playerTurn" || !card) throw new Error("Pick a seed without an opening 21");
  state = advance(state, { type: "swap", cardId: card.id });

  await page.goto(`/?seed=${seed}`);
  await page.getByRole("button", { name: "Austeilen" }).click();
  await page.getByRole("button", { name: "Tauschen (2)" }).click();
  await page.getByRole("button", { name: `${formatCard(card)} tauschen` }).click();

  await expectTable(page, state);
});

test("a double click on Deal does not press the button that follows", async ({ page }) => {
  const state = advance(createInitialState("swap-1"), { type: "deal" });
  await openPaused(page, "swap-1");
  // The turn buttons appear in the same place, so the second click has to hit the position.
  const box = await page.getByRole("button", { name: "Austeilen" }).boundingBox();
  if (!box) throw new Error("Deal is not visible");
  const center = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.click(...center);
  await expectCards(page, "Deine Hand", state.hand?.playerCards ?? []);
  await page.clock.runFor(200);
  await page.mouse.click(...center);
  await page.clock.runFor(1000);
  await expect(page.getByRole("button", { name: "Karte", exact: true })).toBeEnabled();
  await expectTable(page, state);
});

test("keyboard focus moves on to the next button", async ({ page }) => {
  await page.goto("/?seed=swap-1");
  await page.getByRole("button", { name: "Austeilen" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Karte", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Halten" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Austeilen" })).toBeFocused();
});

test("holding Enter presses a button only once", async ({ page }) => {
  const state = advance(createInitialState("swap-1"), { type: "deal" });
  await openPaused(page, "swap-1");
  await page.getByRole("button", { name: "Austeilen" }).focus();
  // Without an "up" in between, every further "down" counts as a key repeat.
  await page.keyboard.down("Enter");
  await page.clock.runFor(1000);
  await expect(page.getByRole("button", { name: "Karte", exact: true })).toBeFocused();
  await page.keyboard.down("Enter");
  await page.clock.runFor(1000);
  await expectTable(page, state);
  await page.keyboard.up("Enter");
});

test("keyboard focus moves through the shop to the next table", async ({ page }) => {
  // This seed clears the first table with an opening blackjack.
  await page.goto("/?seed=motion-1");
  await page.getByRole("button", { name: "Austeilen" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Zum Shop" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Pik A auswählen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Pik A für 3 Euronen entfernen" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Weiter zu Tisch 2 (Ziel: 75)" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Austeilen" })).toBeFocused();
});

test("focus outside the game is left alone", async ({ page }) => {
  await page.goto("/?seed=swap-1");
  await page.getByRole("button", { name: "Austeilen" }).click();
  await page.getByText("So wird gespielt").focus();
  await expect(page.getByRole("button", { name: "Karte", exact: true })).toBeEnabled();
  await expect(page.getByText("So wird gespielt")).toBeFocused();
});

// The clock is paused, so each step shows one moment of the playback.
test.describe("with animations", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  const EVENT_PAUSE_MS = 380;

  test("blocks controls and hides the result until playback ends", async ({ page }) => {
    // Stand wins against three dealer cards: reveal, draw, bust or compare, result.
    const seed = "motion-0";
    const dealt = advance(createInitialState(seed), { type: "deal" });
    const finished = advance(dealt, { type: "stand" });
    expect(finished).toMatchObject({ phase: "waitingForDeal", score: 15 });
    expect(finished.hand?.dealerCards).toHaveLength(3);
    await openPaused(page, seed);
    const deal = page.getByRole("button", { name: "Austeilen" });
    const hit = page.getByRole("button", { name: "Karte", exact: true });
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

    await page.getByRole("button", { name: "Halten" }).click();
    for (let shownEvents = 1; shownEvents <= 2; shownEvents++) {
      await expect(hit).toBeDisabled();
      await expect(deal).toHaveCount(0);
      await expect(page.getByTestId("score")).toHaveText("0 / 40");
      await page.clock.runFor(EVENT_PAUSE_MS);
    }
    await expect(page.getByTestId("score")).toHaveText("15 / 40");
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
    const deal = page.getByRole("button", { name: "Austeilen" });
    const title = page.getByRole("heading", { name: "Tisch geschafft" });

    await deal.click();
    // Four cards and the hole card.
    for (let shownEvents = 1; shownEvents <= 5; shownEvents++) {
      await expect(deal).toBeDisabled();
      await expect(title).toHaveCount(0);
      await expect(page.getByTestId("score")).toHaveText("0 / 40");
      await page.clock.runFor(EVENT_PAUSE_MS);
    }
    await expect(page.getByTestId("score")).toHaveText("62 / 40");
    await page.clock.runFor(EVENT_PAUSE_MS);
    await expect(title).toBeVisible();
    await expectTable(page, cleared);
  });
});
