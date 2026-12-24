export function ScoringHelp() {
  return (
    <details className="help">
      <summary>How to play</summary>
      <ul>
        <li>Beat the dealer without going over 21. A win scores your hand total.</li>
        <li>Exactly 21: +10 chips. Blackjack: +10 chips and double score.</li>
        <li>Double down: one last card, double score if you win.</li>
        <li>Swap: replace one of your cards. Two swaps per table.</li>
        <li>Push: half of your total. Loss or bust: nothing.</li>
        <li>Your deck has only 26 cards, spades and hearts.</li>
      </ul>
    </details>
  );
}
