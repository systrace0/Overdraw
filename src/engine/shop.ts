import type { ActionError, ActionResult } from "./actions";
import { JOKER_IDS, JOKERS, type JokerId } from "./content/jokers";
import { shuffle } from "./random";
import type { GameState } from "./state";

export const REMOVAL_PRICE = 3;
export const MIN_DECK_SIZE = 15;
export const RESPIN_PRICE = 2;
export const MAX_JOKERS = 5;
const OFFER_COUNT = 2;

/** Null if the player can remove a card now. */
export function getRemovalError(state: GameState): ActionError | null {
  if (state.hasRemovedCard) return "removalAlreadyUsed";
  if (state.ownedCards.length <= MIN_DECK_SIZE) return "deckTooSmall";
  return state.cash < REMOVAL_PRICE ? "notEnoughCash" : null;
}

/** Null if the player can buy this joker now. Only meaningful in the shop. */
export function getBuyError(state: GameState, jokerId: JokerId): ActionError | null {
  if (!state.jokerOffers.includes(jokerId)) return "jokerNotOffered";
  if (state.jokers.length >= MAX_JOKERS) return "jokerSlotsFull";
  return state.cash < JOKERS[jokerId].price ? "notEnoughCash" : null;
}

/** Null if at least one offer can be bought. Otherwise the problem with the first offer. */
export function getAnyBuyError(state: GameState): ActionError | null {
  const errors = state.jokerOffers.filter((id) => id !== null).map((id) => getBuyError(state, id));
  if (errors.includes(null)) return null;
  return errors[0] ?? "jokerNotOffered";
}

/** Null if the player can respin now. */
export function getRespinError(state: GameState): ActionError | null {
  if (state.hasRespun) return "respinAlreadyUsed";
  // Otherwise the player would pay for the same offers again.
  if (getAvailableJokers(state).every((id) => state.jokerOffers.includes(id))) return "noNewJokers";
  return state.cash < RESPIN_PRICE ? "notEnoughCash" : null;
}

export function enterShop(state: GameState): ActionResult {
  const next = drawOffers({ ...state, phase: "shop" });
  return { ok: true, state: next, events: [{ type: "shopEntered", offers: next.jokerOffers }] };
}

export function respin(state: GameState): ActionResult {
  const next = drawOffers({ ...state, cash: state.cash - RESPIN_PRICE, hasRespun: true });
  return {
    ok: true,
    state: next,
    events: [{ type: "shopRespun", offers: next.jokerOffers, price: RESPIN_PRICE }],
  };
}

export function buyJoker(state: GameState, jokerId: JokerId): ActionResult {
  const reason = getBuyError(state, jokerId);
  if (reason) return { ok: false, reason };
  const { price } = JOKERS[jokerId];
  return {
    ok: true,
    state: {
      ...state,
      cash: state.cash - price,
      jokers: [...state.jokers, jokerId],
      jokerOffers: state.jokerOffers.map((id) => (id === jokerId ? null : id)),
    },
    events: [{ type: "jokerBought", jokerId, price }],
  };
}

export function removeCard(state: GameState, cardId: string): ActionResult {
  const card = state.ownedCards.find(({ id }) => id === cardId);
  if (!card) return { ok: false, reason: "cardNotOwned" };
  return {
    ok: true,
    state: {
      ...state,
      cash: state.cash - REMOVAL_PRICE,
      ownedCards: state.ownedCards.filter(({ id }) => id !== cardId),
      hasRemovedCard: true,
    },
    events: [{ type: "cardRemoved", card, price: REMOVAL_PRICE }],
  };
}

function getAvailableJokers({ jokers }: GameState): JokerId[] {
  return JOKER_IDS.filter((id) => !jokers.includes(id));
}

/** Fills all slots with jokers the player does not own. Those on offer now come back last. */
function drawOffers(state: GameState): GameState {
  const { items, random } = shuffle(getAvailableJokers(state), state.random.shop);
  const isOffered = (id: JokerId) => state.jokerOffers.includes(id);
  const newFirst = [...items.filter((id) => !isOffered(id)), ...items.filter(isOffered)];
  return {
    ...state,
    jokerOffers: newFirst.slice(0, OFFER_COUNT),
    random: { ...state.random, shop: random },
  };
}
