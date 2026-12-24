export function ScoringHelp() {
  return (
    <details className="help">
      <summary>So wird gespielt</summary>
      <ul>
        <li>Schaffe 3 Tische, um den Run zu gewinnen. Ohne Hände ist der Run vorbei.</li>
        <li>Schlage den Dealer, ohne über 21 zu kommen. Ein Sieg bringt deinen Handwert.</li>
        <li>Sieg mit genau 21: +10 Chips. Sieg mit Blackjack: +10 Chips und doppelte Punkte.</li>
        <li>Verdoppeln: nur mit zwei Karten. Eine letzte Karte, bei Sieg doppelte Punkte.</li>
        <li>Tauschen: Ersetze eine deiner Karten, zweimal pro Tisch.</li>
        <li>Unentschieden: halber Handwert, abgerundet. Verloren oder überkauft: nichts.</li>
        <li>Ein geschaffter Tisch bringt Euronen, und mehr für jede ungenutzte Hand.</li>
        <li>Im Shop kannst du eine Karte dauerhaft aus deinem Deck entfernen.</li>
      </ul>
    </details>
  );
}
