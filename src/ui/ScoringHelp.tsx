export function ScoringHelp() {
  return (
    <details className="help">
      <summary>So wird gespielt</summary>
      <ul>
        <li>Schaffe 3 Tische, um den Run zu gewinnen. Ohne Hände ist der Run vorbei.</li>
        <li>Schlage den Dealer, ohne über 21 zu kommen. Punkte = Chips × Mult.</li>
        <li>Sieg: Handwert als Chips, Mult 1. Mit genau 21: +10 Chips. Mit Blackjack: Mult 2.</li>
        <li>
          Push (Gleichstand): halber Handwert, abgerundet. Verloren oder Bust (über 21): nichts.
        </li>
        <li>Hit: noch eine Karte. Stand: Dein Zug endet.</li>
        <li>Double Down: nur mit zwei Karten. Eine letzte Karte, bei Sieg Mult ×2.</li>
        <li>Swap: Ersetze eine deiner Karten, zweimal pro Tisch.</li>
        <li>Tischregeln ändern das Spiel an Tisch 2 und 3.</li>
        <li>Ein geschaffter Tisch bringt Euronen, und mehr für jede ungenutzte Hand.</li>
        <li>Im Shop kaufst du Joker. Sie wirken an allen weiteren Tischen von selbst.</li>
      </ul>
    </details>
  );
}
