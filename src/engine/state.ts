import { createDealerCards, createPlayerStartingCards, type Card } from "./cards";
import { createShuffledDeck, type DeckState } from "./deck";
import { createRandomStreams, type RandomStreams } from "./random";

const TARGET_SCORE = 40;
const HANDS_PER_TABLE = 5;
const SWAPS_PER_TABLE = 2;

export type Participant = "player" | "dealer";

export type Phase = "waitingForDeal" | "playerTurn" | "tableCleared" | "tableLost";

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
  readonly targetScore: number;
  readonly score: number;
  /** Hands that have not been dealt yet. */
  readonly handsLeft: number;
  readonly swapsLeft: number;
  /**
   * The current hand, or null before the first deal. A finished hand stays here for display until
   * the next deal, although its cards are already in the discard piles.
   */
  readonly hand: HandState | null;
  readonly playerDeck: DeckState;
  readonly dealerDeck: DeckState;
  readonly random: RandomStreams;
}

export function createInitialState(seed: string): GameState {
  const random = createRandomStreams(seed);
  const player = createShuffledDeck(createPlayerStartingCards(), random.playerDeck);
  const dealer = createShuffledDeck(createDealerCards(), random.dealerDeck);
  return {
    phase: "waitingForDeal",
    targetScore: TARGET_SCORE,
    score: 0,
    handsLeft: HANDS_PER_TABLE,
    swapsLeft: SWAPS_PER_TABLE,
    hand: null,
    playerDeck: player.deck,
    dealerDeck: dealer.deck,
    random: { ...random, playerDeck: player.random, dealerDeck: dealer.random },
  };
}

/** The dealer cards that are face up. The UI must not show or count any others. */
export function getVisibleDealerCards(hand: HandState): readonly Card[] {
  return hand.outcome ? hand.dealerCards : hand.dealerCards.slice(0, 1);
}
