import type { Card } from "../cards";

/** Never rename an id after release, because saves refer to it. */
export type JokerId = "safetyNet" | "luckySeven" | "fullGrip" | "hotStreak" | "highRoller";

/** What a joker can look at when the player has won a hand. */
export interface WonHand {
  readonly cards: readonly Card[];
  /** Wins at this table directly before this hand. */
  readonly winStreak: number;
}

/** Data and hooks. A joker without a hook keeps the normal rule. */
export interface JokerDefinition {
  /** Shown to the player: an English name, and a German text with English blackjack terms. */
  readonly name: string;
  readonly description: string;
  readonly price: number;
  /** The highest total with which the player is not bust. */
  readonly bustLimit?: number;
  /** Mult added to a won hand. With 0, the joker does not trigger. */
  readonly addMult?: (hand: WonHand) => number;
  /** Replaces the mult of a won double down. */
  readonly doubleDownMult?: number;
}

export const JOKERS: Readonly<Record<JokerId, JokerDefinition>> = {
  safetyNet: {
    name: "Safety Net",
    description:
      "Du bist erst ab 24 bust. 22 und 23 zählen gegen den Dealer als 21, bringen aber 22 und 23 Chips.",
    price: 6,
    bustLimit: 23,
  },
  luckySeven: {
    name: "Lucky Seven",
    description: "Bei einem Sieg: +3 Mult für jede 7 in deiner Hand.",
    price: 5,
    addMult: ({ cards }) => 3 * cards.filter(({ rank }) => rank === "7").length,
  },
  fullGrip: {
    name: "Full Grip",
    description: "+5 Mult, wenn du mit fünf oder mehr Karten gewinnst.",
    price: 5,
    addMult: ({ cards }) => (cards.length >= 5 ? 5 : 0),
  },
  hotStreak: {
    name: "Hot Streak",
    description: "Bei einem Sieg: +1 Mult für jeden Sieg direkt davor an diesem Tisch.",
    price: 5,
    addMult: ({ winStreak }) => winStreak,
  },
  highRoller: {
    name: "High Roller",
    description: "Ein Double Down gibt bei einem Sieg Mult ×3 statt ×2.",
    price: 4,
    doubleDownMult: 3,
  },
};

export const JOKER_IDS = Object.keys(JOKERS) as JokerId[];
