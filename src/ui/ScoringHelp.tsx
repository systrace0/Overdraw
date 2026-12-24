export function ScoringHelp() {
  return (
    <details className="help">
      <summary>How to play</summary>
      <ul>
        <li>Clear 3 tables to win the run. Run out of hands and the run ends.</li>
        <li>Beat the dealer without going over 21. A win scores your hand total.</li>
        <li>Win with exactly 21: +10 chips. Win with a blackjack: +10 chips and double score.</li>
        <li>Double down: with two cards only. One last card, double score if you win.</li>
        <li>Swap: replace one of your cards. Two swaps per table.</li>
        <li>Push: half of your total, rounded down. Loss or bust: nothing.</li>
        <li>A cleared table pays cash, and more for every hand you did not need.</li>
        <li>In the shop between tables, you can pay to remove a card from your deck for good.</li>
      </ul>
    </details>
  );
}
