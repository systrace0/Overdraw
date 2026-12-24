import { createDealerCards, createPlayerStartingCards, type Card } from "./cards";
import type { JokerId } from "./content/jokers";
import { BOSS_RULE_IDS, NORMAL_RULE_IDS, type TableRuleId } from "./content/tableRules";
import { createShuffledDeck, type DeckState } from "./deck";
import { createRandomStreams, randomInt, type RandomState, type RandomStreams } from "./random";

const TARGET_SCORES = [35, 75, 130];
/** The rules each table can have. An empty list means that it has none. */
const TABLE_RULE_POOLS: readonly (readonly TableRuleId[])[] = [[], NORMAL_RULE_IDS, BOSS_RULE_IDS];
export const TABLE_COUNT = TARGET_SCORES.length;
const STARTING_CASH = 4;
export const HANDS_PER_TABLE = 5;
export const SWAPS_PER_TABLE = 2;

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

/** What a joker did in a hand. */
export type JokerEffect =
  | { readonly type: "bustPrevented" }
  | { readonly type: "multAdded"; readonly amount: number }
  /** The joker replaced the mult of a double down with this one. */
  | { readonly type: "doubleDownMult"; readonly mult: number };

export interface JokerTrigger {
  readonly jokerId: JokerId;
  readonly effect: JokerEffect;
}

export interface HandOutcome {
  readonly result: HandResult;
  /** Whether this would be a push, but the table rule makes it a loss. */
  readonly isLostPush: boolean;
  /** Whether the player had a natural blackjack. Never true after a swap. */
  readonly isNatural: boolean;
  readonly chips: number;
  /** Mult before jokers and double down. 0 for a loss. */
  readonly baseMult: number;
  /** What a won double down multiplies the mult by, jokers included. Otherwise 1. */
  readonly doubleDownMult: number;
  /** `(baseMult + mult added by jokers) x doubleDownMult` */
  readonly mult: number;
  /** `chips x mult`, rounded down. */
  readonly score: number;
  /** The jokers that helped with this score, in the order in which they count. */
  readonly jokerTriggers: readonly JokerTrigger[];
}

export interface HandState {
  readonly playerCards: readonly Card[];
  /** `getVisibleDealerCards` tells which of them are face up. */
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
  /** Whole Euronen. */
  readonly cash: number;
  /**
   * Every card the player owns. The deck is rebuilt from this list for each table, so until the
   * next table starts, the piles still hold a card that was removed in the shop.
   */
  readonly ownedCards: readonly Card[];
  /** The jokers the player owns, in the order of purchase. */
  readonly jokers: readonly JokerId[];
  /** One entry per table, fixed when the run is created. Null means no rule. */
  readonly tableRules: readonly (TableRuleId | null)[];
  /** The joker slots of the current shop visit. Null marks a slot that was bought empty. */
  readonly jokerOffers: readonly (JokerId | null)[];
  /** Whether the respin of the current shop visit is used up. */
  readonly hasRespun: boolean;
  /** Whether the card removal of the current shop visit is used up. */
  readonly hasRemovedCard: boolean;
  readonly targetScore: number;
  readonly score: number;
  /** Hands that have not been dealt yet. */
  readonly handsLeft: number;
  readonly swapsLeft: number;
  /** Wins in a row at this table, up to the last finished hand. */
  readonly winStreak: number;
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
  const random = createRandomStreams(seed);
  const rules = drawTableRules(random.tableRules);
  return createTable(1, {
    cash: STARTING_CASH,
    ownedCards: createPlayerStartingCards(),
    jokers: [],
    tableRules: rules.tableRules,
    random: { ...random, tableRules: rules.random },
  });
}

function drawTableRules(start: RandomState) {
  let random = start;
  const tableRules = TABLE_RULE_POOLS.map((pool): TableRuleId | null => {
    if (pool.length === 0) return null;
    const roll = randomInt(random, pool.length);
    random = roll.random;
    return pool[roll.value] ?? null;
  });
  return { tableRules, random };
}

/** What the player takes from one table to the next. */
type CarriedOver = Pick<GameState, "cash" | "ownedCards" | "jokers" | "tableRules" | "random">;

/** Sets up a table before its first deal, with both decks complete and freshly shuffled. */
export function createTable(
  tableNumber: number,
  { cash, ownedCards, jokers, tableRules, random }: CarriedOver,
): GameState {
  const player = createShuffledDeck(ownedCards, random.playerDeck);
  const dealer = createShuffledDeck(createDealerCards(), random.dealerDeck);
  return {
    phase: "waitingForDeal",
    tableNumber,
    cash,
    ownedCards,
    jokers,
    tableRules,
    jokerOffers: [],
    hasRespun: false,
    hasRemovedCard: false,
    targetScore: getTargetScore(tableNumber),
    score: 0,
    handsLeft: HANDS_PER_TABLE,
    swapsLeft: SWAPS_PER_TABLE,
    winStreak: 0,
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
