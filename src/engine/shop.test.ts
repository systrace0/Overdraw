import { describe, expect, it } from "vitest";
import {
  applyAction,
  getActionError,
  getAllowedActions,
  type Action,
  type ActionError,
} from "./actions";
import { createPlayerStartingCards } from "./cards";
import { JOKER_IDS, JOKERS, type JokerId } from "./content/jokers";
import { getBuyError } from "./shop";
import { createInitialState, type GameState } from "./state";
import { createShopState, createTestState, play } from "./test-helpers";

const ENTER_SHOP: Action = { type: "enterShop" };
const LEAVE_SHOP: Action = { type: "leaveShop" };
const RESPIN: Action = { type: "respin" };

function remove(cardId: string): Action {
  return { type: "removeCard", cardId };
}

function buy(jokerId: JokerId): Action {
  return { type: "buyJoker", jokerId };
}

function enterShop(seed: string, overrides: Partial<GameState> = {}) {
  return play({ ...createInitialState(seed), phase: "tableCleared", ...overrides }, ENTER_SHOP);
}

/** Every rejection must leave the state alone and be known before the action is tried. */
function expectRejected(state: GameState, action: Action, reason: ActionError) {
  const before = structuredClone(state);
  expect(applyAction(state, action)).toEqual({ ok: false, reason });
  expect(getActionError(state, action.type)).toBe(reason);
  expect(getAllowedActions(state)).not.toContain(action.type);
  expect(state).toEqual(before);
}

const SEEDS = Array.from({ length: 100 }, (_, i) => `offers-${i}`);

describe("prices", () => {
  it("match the design doc", () => {
    expect(JOKER_IDS.map((id) => [JOKERS[id].name, JOKERS[id].price])).toEqual([
      ["Sicherheitsnetz", 6],
      ["Glückssieben", 5],
      ["Volle Pranke", 5],
      ["Glückssträhne", 5],
      ["High Roller", 4],
    ]);
  });
});

describe("entering the shop", () => {
  it("offers 2 different jokers and changes only the phase, the offers and the shop stream", () => {
    const { state: cleared } = play(
      createTestState(["10", "9"], ["10", "8"], { score: 21 }),
      { type: "deal" },
      { type: "stand" },
    );
    const { state, events } = play(cleared, ENTER_SHOP);
    expect(events).toEqual([{ type: "shopEntered", offers: state.jokerOffers }]);
    expect(new Set(state.jokerOffers).size).toBe(2);
    expect(state).toEqual({
      ...cleared,
      phase: "shop",
      jokerOffers: state.jokerOffers,
      random: { ...cleared.random, shop: state.random.shop },
    });
    expect(getAllowedActions(state)).toEqual(["buyJoker", "respin", "removeCard", "leaveShop"]);
  });

  it("offers every joker sooner or later, but none the player owns", () => {
    const offered = new Set(SEEDS.flatMap((seed) => enterShop(seed).state.jokerOffers));
    expect([...offered].sort()).toEqual([...JOKER_IDS].sort());

    const jokers: JokerId[] = ["luckySeven", "highRoller"];
    const others = new Set(SEEDS.flatMap((seed) => enterShop(seed, { jokers }).state.jokerOffers));
    expect([...others].sort()).toEqual(["fullGrip", "hotStreak", "safetyNet"]);
  });

  it.each([
    { owned: 3, offers: 2 },
    { owned: 4, offers: 1 },
    { owned: 5, offers: 0 },
  ])("offers $offers with $owned jokers owned", ({ owned, offers }) => {
    const { jokerOffers } = enterShop("few", { jokers: JOKER_IDS.slice(0, owned) }).state;
    expect(jokerOffers).toHaveLength(offers);
  });
});

describe("buying a joker", () => {
  it("costs its price, adds the joker last and empties the slot", () => {
    const start = createShopState({
      cash: 11,
      jokers: ["fullGrip"],
      jokerOffers: ["safetyNet", "hotStreak"],
    });
    const first = play(start, buy("hotStreak"));
    expect(first.events).toEqual([{ type: "jokerBought", jokerId: "hotStreak", price: 5 }]);
    expect(first.state).toEqual({
      ...start,
      cash: 6,
      jokers: ["fullGrip", "hotStreak"],
      jokerOffers: ["safetyNet", null],
    });
    expect(play(first.state, buy("safetyNet")).state).toMatchObject({
      cash: 0,
      jokers: ["fullGrip", "hotStreak", "safetyNet"],
      jokerOffers: [null, null],
    });
  });

  it("keeps the joker for the next table and clears the offers", () => {
    const start = createShopState({ jokerOffers: ["highRoller", "safetyNet"] });
    expect(play(start, buy("highRoller"), LEAVE_SHOP).state).toMatchObject({
      tableNumber: 2,
      jokers: ["highRoller"],
      jokerOffers: [],
    });
  });

  it("is rejected without enough cash", () => {
    const start = createShopState({ cash: 3, jokerOffers: ["highRoller", "safetyNet"] });
    expectRejected(start, buy("highRoller"), "notEnoughCash");
  });

  it("depends on the price of each offer", () => {
    const state = createShopState({ cash: 5, jokerOffers: ["safetyNet", "highRoller"] });
    expect(getAllowedActions(state)).toContain("buyJoker");
    expect(getBuyError(state, "highRoller")).toBeNull();
    expect(getBuyError(state, "safetyNet")).toBe("notEnoughCash");
    expect(applyAction(state, buy("safetyNet"))).toEqual({ ok: false, reason: "notEnoughCash" });
  });

  it("is rejected with 5 jokers", () => {
    // Cannot happen with only 5 different jokers in the game, but more will come.
    const start = createShopState({ cash: 20, jokers: JOKER_IDS, jokerOffers: ["highRoller"] });
    expectRejected(start, buy("highRoller"), "jokerSlotsFull");
  });

  it("is rejected for a joker that is not or no longer on offer", () => {
    const start = createShopState({ cash: 20, jokerOffers: ["highRoller", "safetyNet"] });
    const rejected = { ok: false, reason: "jokerNotOffered" };
    expect(applyAction(start, buy("fullGrip"))).toEqual(rejected);
    const { state } = play(start, buy("highRoller"));
    expect(applyAction(state, buy("highRoller"))).toEqual(rejected);
    expectRejected(play(state, buy("safetyNet")).state, buy("safetyNet"), "jokerNotOffered");
  });
});

describe("respin", () => {
  it("replaces both offers with new ones for 2 Euronen", () => {
    for (const seed of SEEDS) {
      const shop = enterShop(seed).state;
      const { state, events } = play(shop, RESPIN);
      expect(events).toEqual([{ type: "shopRespun", offers: state.jokerOffers, price: 2 }]);
      expect(new Set([...shop.jokerOffers, ...state.jokerOffers]).size).toBe(4);
      expect(state).toEqual({
        ...shop,
        cash: 2,
        hasRespun: true,
        jokerOffers: state.jokerOffers,
        random: { ...shop.random, shop: state.random.shop },
      });
    }
  });

  it("refills a slot that was bought empty, without the joker just bought", () => {
    const start = createShopState({ cash: 7, jokerOffers: ["luckySeven", "fullGrip"] });
    const { state } = play(start, buy("luckySeven"), RESPIN);
    expect(state.jokerOffers).toHaveLength(2);
    expect(state.jokerOffers).not.toContain("luckySeven");
    expect(state.jokerOffers).not.toContain("fullGrip");
    expect(state.cash).toBe(0);
  });

  it("brings back an earlier offer only if there are not enough new jokers", () => {
    const start = createShopState({
      jokers: ["luckySeven", "fullGrip"],
      jokerOffers: ["safetyNet", "hotStreak"],
    });
    const { jokerOffers } = play(start, RESPIN).state;
    expect(jokerOffers[0]).toBe("highRoller");
    expect(["safetyNet", "hotStreak"]).toContain(jokerOffers[1]);
  });

  it("works once per visit", () => {
    const { state } = play(enterShop("once", { cash: 10 }).state, RESPIN);
    expectRejected(state, RESPIN, "respinAlreadyUsed");
    const next = play(state, LEAVE_SHOP).state;
    const secondShop = play({ ...next, phase: "tableCleared" }, ENTER_SHOP).state;
    expect(getAllowedActions(secondShop)).toContain("respin");
  });

  it("is rejected with 1 Eurone", () => {
    expectRejected(enterShop("poor", { cash: 1 }).state, RESPIN, "notEnoughCash");
  });

  it.each([3, 4, 5])("is rejected with %d jokers, because nothing new is left", (owned) => {
    const { state } = enterShop("few", { jokers: JOKER_IDS.slice(0, owned) });
    expectRejected(state, RESPIN, "noNewJokers");
  });
});

describe("card removal", () => {
  it("removes one owned card for 3 Euronen", () => {
    const { state, events } = play(createShopState({ cash: 10 }), remove("player-hearts-5"));
    expect(events).toEqual([
      {
        type: "cardRemoved",
        card: { id: "player-hearts-5", rank: "5", suit: "hearts" },
        price: 3,
      },
    ]);
    expect(state).toMatchObject({ phase: "shop", cash: 7, hasRemovedCard: true });
    expect(state.ownedCards).toEqual(
      createPlayerStartingCards().filter(({ id }) => id !== "player-hearts-5"),
    );
  });

  it("allows a removal with exactly 3 Euronen", () => {
    expect(play(createShopState({ cash: 3 }), remove("player-spades-2")).state.cash).toBe(0);
  });

  it("allows a removal that leaves exactly 15 cards", () => {
    const start = createShopState({ ownedCards: createPlayerStartingCards().slice(0, 16) });
    expect(play(start, remove("player-spades-2")).state.ownedCards).toHaveLength(15);
  });

  it.each<{ name: string; state: GameState; reason: ActionError }>([
    { name: "with 2 Euronen", state: createShopState({ cash: 2 }), reason: "notEnoughCash" },
    {
      name: "that would leave 14 cards",
      state: createShopState({ ownedCards: createPlayerStartingCards().slice(0, 15) }),
      reason: "deckTooSmall",
    },
    {
      name: "for the second time in one visit",
      state: play(createShopState({ cash: 10 }), remove("player-spades-3")).state,
      reason: "removalAlreadyUsed",
    },
  ])("rejects a removal $name", ({ state, reason }) => {
    expectRejected(state, remove("player-spades-2"), reason);
  });

  it("rejects the removal of a card the player does not own", () => {
    const rejected = { ok: false, reason: "cardNotOwned" };
    expect(applyAction(createShopState(), remove("dealer-spades-2"))).toEqual(rejected);
    const { ownedCards } = play(createShopState(), remove("player-spades-2")).state;
    expect(applyAction(createShopState({ ownedCards }), remove("player-spades-2"))).toEqual(
      rejected,
    );
  });

  it("is independent of the joker offers", () => {
    const { state } = play(enterShop("both", { cash: 20 }).state, remove("player-spades-2"));
    expect(getAllowedActions(state)).toEqual(["buyJoker", "respin", "leaveShop"]);
  });
});

describe("shop actions", () => {
  it("are possible only in their phase", () => {
    const wrongPhase = { ok: false, reason: "wrongPhase" };
    const waiting: GameState = { ...createInitialState("seed"), jokerOffers: ["highRoller"] };
    const cleared: GameState = { ...waiting, phase: "tableCleared" };
    const inShop = [buy("highRoller"), RESPIN, remove("player-spades-2"), LEAVE_SHOP];
    for (const action of [ENTER_SHOP, ...inShop]) {
      expect(applyAction(waiting, action)).toEqual(wrongPhase);
    }
    for (const action of inShop) expect(applyAction(cleared, action)).toEqual(wrongPhase);
    for (const type of ["enterShop", "deal", "stand"] as const) {
      expect(applyAction(createShopState(), { type })).toEqual(wrongPhase);
    }
  });

  it("give the same offers for the same seed", () => {
    const visit = (seed: string) => play(enterShop(seed).state, RESPIN).state;
    expect(visit("same")).toEqual(visit("same"));
  });

  it("draw offers only from the shop stream", () => {
    const { random } = createInitialState("streams");
    const other = createInitialState("other").random;
    const offers = (streams: GameState["random"]) => {
      const shop = enterShop("streams", { random: streams }).state;
      return [shop.jokerOffers, play(shop, RESPIN).state.jokerOffers];
    };
    expect(offers({ ...other, shop: random.shop })).toEqual(offers(random));
  });

  it("never change the cards or rules of the next table", () => {
    const shop = enterShop("streams", { cash: 20 }).state;
    const [offer] = shop.jokerOffers;
    if (!offer) throw new Error("No offer");
    const plain = play(shop, LEAVE_SHOP).state;
    const busy = play(shop, buy(offer), RESPIN, LEAVE_SHOP).state;
    expect(busy.random.shop).not.toEqual(plain.random.shop);
    expect(busy).toEqual({
      ...plain,
      cash: busy.cash,
      jokers: [offer],
      random: { ...plain.random, shop: busy.random.shop },
    });
  });
});
