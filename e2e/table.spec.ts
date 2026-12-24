import { expect, test, type Page } from "@playwright/test";
import { applyAction, getAllowedActions, type Action } from "../src/engine/actions";
import { createInitialState, type GameState } from "../src/engine/state";

function advance(state: GameState, action: Action): GameState {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

async function expectScore(page: Page, state: GameState) {
  await expect(page.getByTestId("score")).toHaveText(`${state.score} / ${state.targetScore}`);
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

// The engine plays the same seed next to the browser, and both must agree.
for (const seed of ["table-1", "table-2", "table-3"]) {
  test(`plays a whole table with seed ${seed}`, async ({ page }) => {
    await page.goto(`/?seed=${seed}`);
    await expect(page.locator("canvas")).toBeVisible();
    let state = createInitialState(seed);

    while (getAllowedActions(state).includes("deal")) {
      await page.getByRole("button", { name: "Deal" }).click();
      state = advance(state, { type: "deal" });
      if (state.phase === "playerTurn") {
        await expect(page.getByRole("img", { name: "Face-down card" })).toHaveCount(1);
        await page.getByRole("button", { name: "Stand" }).click();
        state = advance(state, { type: "stand" });
      }
      await expect(page.getByRole("img", { name: "Face-down card" })).toHaveCount(0);
      await expectScore(page, state);
    }

    const title = state.phase === "tableCleared" ? "Table cleared" : "The house wins";
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.getByRole("button", { name: "New table" }).click();
    await expect(page.getByTestId("score")).toHaveText("0 / 40");
    await expect(page.getByRole("button", { name: "Deal" })).toBeEnabled();
  });
}

test("swaps the chosen card", async ({ page }) => {
  const seed = "swap-1";
  let state = advance(createInitialState(seed), { type: "deal" });
  const card = state.hand?.playerCards[0];
  if (state.phase !== "playerTurn" || !card) throw new Error("Pick a seed without an opening 21");
  state = advance(state, { type: "swap", cardId: card.id });

  await page.goto(`/?seed=${seed}`);
  await page.getByRole("button", { name: "Deal" }).click();
  await page.getByRole("button", { name: "Swap (2)" }).click();
  await page.getByRole("button", { name: `Swap ${card.rank} of ${card.suit}` }).click();

  const labels = (state.hand?.playerCards ?? []).map(({ rank, suit }) => `${rank} of ${suit}`);
  const cards = page.getByRole("group", { name: "You hand" }).getByRole("img");
  await expect(cards).toHaveCount(labels.length);
  for (const [i, label] of labels.entries()) {
    await expect(cards.nth(i)).toHaveAccessibleName(label);
  }
  await expect(page.getByText("Swaps left: 1")).toBeVisible();
});
