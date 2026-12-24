import { PixelText } from "./PixelText";

const RULES = [
  "Schaffe 3 Tische, um den Run zu gewinnen. Ohne Hände ist der Run vorbei.",
  "Schlage den Dealer, ohne über 21 zu kommen. Punkte = Chips × Mult.",
  "Sieg: Handwert als Chips, Mult 1. Mit genau 21: +10 Chips. Mit Blackjack: Mult 2.",
  "Push (Gleichstand): halber Handwert, abgerundet. Verloren oder Bust (über 21): nichts.",
  "Hit: noch eine Karte. Stand: Dein Zug endet.",
  "Double Down: nur mit zwei Karten. Eine letzte Karte, bei Sieg Mult ×2.",
  "Swap: Ersetze eine deiner Karten, zweimal pro Tisch.",
  "Tischregeln ändern das Spiel an Tisch 2 und 3.",
  "Ein geschaffter Tisch bringt Euronen, und mehr für jede ungenutzte Hand.",
  "Im Shop kaufst du Joker. Sie wirken an allen weiteren Tischen von selbst.",
];

export function ScoringHelp() {
  return (
    <ul className="rules">
      {RULES.map((rule) => (
        <li key={rule}>
          <PixelText>{rule}</PixelText>
        </li>
      ))}
    </ul>
  );
}
