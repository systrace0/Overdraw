import { createDealerCards, createPlayerStartingCards, type Card } from "./cards";
import { createShuffledDeck, type DeckState } from "./deck";
import { createRandomStreams, type RandomStreams } from "./random";

const TARGET_SCORES = [40, 75, 130];
export const TABLE_COUNT = TARGET_SCORES.length;
const STARTING_CASH = 4;
const HANDS_PER_TABLE = 5;
const SWAPS_PER_TABLE = 2;

export type Participant = "player" | "dealer";

export type Phase =
  | "waitingForDeal"
  | "playerTurn"
  /** The last hand is still on the table. The shop comes next. */
  | "tableCleared"
  | "shop"
  /** The last table of the run was cleared. */
  | "runWon"
  | "runLost";

export type HandResult = "win" | "push" | "loss";

export interface HandOutcome {
  readonly result: HandResult;
  /** Whether the player had a natural blackjack. Never true after a swap. */
  readonly isNatural: boolean;
  readonly chips: number;
  readonly mult: number;
  /** `chips x mult`, rounded down. */
  readonly score: number;
}

export interface HandState {
  readonly playerCards: readonly Card[];
  /** The second card is the hole card. It is face down until the hand has an outcome. */
  readonly dealerCards: readonly Card[];
  readonly isDoubled: boolean;
  /** A hand with a swap never counts as a natural. */
  readonly hasSwapped: boolean;
  /** Null while the hand is being played. */
  readonly outcome: HandOutcome | null;
}

/** Plain data, so it can be saved as JSON. */
export interface GameState {
  readonly phase: Phase;
  /** Counts from 1 to `TABLE_COUNT`. In the shop, this is still the table just cleared. */
  readonly tableNumber: number;
  /** Whole dollars. */
  readonly cash: number;
  /**
   * Every card the player owns. The deck is rebuilt from this list for each table, so until the
   * next table starts, the piles still hold a card that was removed in the shop.
   */
  readonly ownedCards: readonly Card[];
  /** Whether the card removal of the current shop visit is used up. */
  readonly hasRemovedCard: boolean;
  readonly targetScore: number;
  readonly score: number;
  /** Hands that have not been dealt yet. */
  readonly handsLeft: number;
  readonly swapsLeft: number;
  /**
   * The current hand, or null before the first deal. A finished hand stays here for display until
   * the next deal or table, although its cards are already in the discard piles.
   */
  readonly hand: HandState | null;
  readonly playerDeck: DeckState;
  readonly dealerDeck: DeckState;
  readonly random: RandomStreams;
}

export function createInitialState(seed: string): GameState {
  return createTable(1, {
    cash: STARTING_CASH,
    ownedCards: createPlayerStartingCards(),
    random: createRandomStreams(seed),
  });
}

/** Sets up a table before its first deal, with both decks complete and freshly shuffled. */
export function createTable(
  tableNumber: number,
  { cash, ownedCards, random }: Pick<GameState, "cash" | "ownedCards" | "random">,
): GameState {
  const player = createShuffledDeck(ownedCards, random.playerDeck);
  const dealer = createShuffledDeck(createDealerCards(), random.dealerDeck);
  return {
    phase: "waitingForDeal",
    tableNumber,
    cash,
    ownedCards,
    hasRemovedCard: false,
    targetScore: getTargetScore(tableNumber),
    score: 0,
    handsLeft: HANDS_PER_TABLE,
    swapsLeft: SWAPS_PER_TABLE,
    hand: null,
    playerDeck: player.deck,
    dealerDeck: dealer.deck,
    random: { ...random, playerDeck: player.random, dealerDeck: dealer.random },
  };
}

export function getTargetScore(tableNumber: number): number {
  const target = TARGET_SCORES[tableNumber - 1];
  if (target === undefined) throw new RangeError(`There is no table ${tableNumber}`);
  return target;
}

/** The dealer cards that are face up. The UI must not show or count any others. */
export function getVisibleDealerCards(hand: HandState): readonly Card[] {
  return hand.outcome ? hand.dealerCards : hand.dealerCards.slice(0, 1);
}
