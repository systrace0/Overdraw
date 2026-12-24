import { useRef, useState } from "react";
import { useGameStore } from "../store/gameStore";
import { Controls } from "./Controls";
import { HandView } from "./HandView";
import { OutcomeText } from "./OutcomeText";
import { ScoringHelp } from "./ScoringHelp";
import { TableEnd } from "./TableEnd";
import { useFocusAfterPlayback } from "./useFocusAfterPlayback";

export function GameScreen() {
  const { seed, game, view, act } = useGameStore();
  const [isSwapping, setIsSwapping] = useState(false);
  const playArea = useRef<HTMLDivElement>(null);
  useFocusAfterPlayback(playArea);

  const dealerCards = view.dealerCards.map(({ card, faceDown }) => (faceDown ? null : card));
  const isTableOver = game.phase === "tableCleared" || game.phase === "runLost";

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

      <div ref={playArea}>
        <section className="hands">
          <HandView name="Dealer" label="Dealer hand" cards={dealerCards} />
          <OutcomeText outcome={view.outcome} isBust={view.isBust} />
          <HandView
            name="You"
            label="Your hand"
            cards={view.playerCards}
            onPick={isSwapping ? swap : undefined}
          />
        </section>

        {isTableOver ? (
          <TableEnd />
        ) : (
          <Controls isSwapping={isSwapping} onToggleSwap={() => setIsSwapping(!isSwapping)} />
        )}
      </div>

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

      <ScoringHelp />
      <p className="seed">Seed: {seed}</p>
    </div>
  );
}
