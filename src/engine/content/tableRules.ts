/** Never rename an id after release, because saves refer to it. */
export type TableRuleId = "plainFaces" | "blindDealer" | "houseEdge";

/** Data only so far. A rule without a value keeps the normal rule. */
export interface TableRuleDefinition {
  /** Shown to the player: an English name, and a German text with English blackjack terms. */
  readonly name: string;
  readonly description: string;
  /** Boss rules appear only at the last table, and the others never do. */
  readonly isBoss: boolean;
  /** What a jack, queen or king counts, for both sides. */
  readonly faceCardValue?: number;
  /** Whether both dealer cards stay face down until the player's turn ends. */
  readonly hidesDealerCards?: boolean;
  /** The lowest total at which the dealer stops drawing. */
  readonly dealerStandsOn?: number;
  readonly dealerWinsPushes?: boolean;
}

export const TABLE_RULES: Readonly<Record<TableRuleId, TableRuleDefinition>> = {
  plainFaces: {
    name: "Plain Faces",
    description: "J, Q und K zählen nur 5, für dich und den Dealer.",
    isBoss: false,
    faceCardValue: 5,
  },
  blindDealer: {
    name: "Blind Dealer",
    description: "Beide Karten des Dealers bleiben verdeckt, bis dein Zug vorbei ist.",
    isBoss: false,
    hidesDealerCards: true,
  },
  houseEdge: {
    name: "House Edge",
    description: "Der Dealer zieht bis 17, hält erst ab 18 und gewinnt jeden Push.",
    isBoss: true,
    dealerStandsOn: 18,
    dealerWinsPushes: true,
  },
};

const TABLE_RULE_IDS = Object.keys(TABLE_RULES) as TableRuleId[];
export const NORMAL_RULE_IDS = TABLE_RULE_IDS.filter((id) => !TABLE_RULES[id].isBoss);
export const BOSS_RULE_IDS = TABLE_RULE_IDS.filter((id) => TABLE_RULES[id].isBoss);
