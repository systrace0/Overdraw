import { useState } from "react";
import { evaluateHand } from "../engine/hand";
import { useGameStore } from "../store/gameStore";
import { Controls } from "./Controls";
import { HandView } from "./HandView";
import { OutcomeText } from "./OutcomeText";
import { ScoringHelp } from "./ScoringHelp";
import { TableEnd } from "./TableEnd";

export function GameScreen() {
  const { seed, game, view, isPlaying, act } = useGameStore();
  const [isSwapping, setIsSwapping] = useState(false);

  const dealerCards = view.dealerCards.map(({ card, faceDown }) => (faceDown ? null : card));
  const isTableOver = game.phase === "tableCleared" || game.phase === "tableLost";

  function swap(cardId: string) {
    setIsSwapping(false);
    act({ type: "swap", cardId });
  }

  return (
    <div className="screen">
      <header className="title">
        <h1>Overdraw</h1>
        <p>Reach {game.targetScore} points before you run out of hands.</p>
      </header>

      <section className="hands">
        <HandView name="Dealer" cards={dealerCards} />
        <OutcomeText outcome={view.outcome} isBust={evaluateHand(view.playerCards).isBust} />
        <HandView name="You" cards={view.playerCards} onPick={isSwapping ? swap : undefined} />
      </section>

      <aside className="players">
        <div className="player">
          <span>You</span>
          <strong data-testid="score">
            {view.score} / {game.targetScore}
          </strong>
          <span className="player-status">
            Hands left: {game.handsLeft} · Swaps left: {game.swapsLeft}
          </span>
        </div>
      </aside>

      {isTableOver && !isPlaying ? (
        <TableEnd />
      ) : (
        <Controls isSwapping={isSwapping} onToggleSwap={() => setIsSwapping(!isSwapping)} />
      )}

      <ScoringHelp />
      <p className="seed">Seed: {seed}</p>
    </div>
  );
}
