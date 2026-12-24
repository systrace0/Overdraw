import { useState } from "react";
import { useGameStore } from "../store/gameStore";
import { Controls } from "./Controls";
import { HandView } from "./HandView";
import { OutcomeText } from "./OutcomeText";
import { TableEnd } from "./TableEnd";

export function TableScreen() {
  const { game, view, act } = useGameStore();
  const [isSwapping, setIsSwapping] = useState(false);

  const dealerCards = view.dealerCards.map(({ card, faceDown }) => (faceDown ? null : card));
  const isTableOver = ["tableCleared", "runWon", "runLost"].includes(game.phase);

  function swap(cardId: string) {
    setIsSwapping(false);
    act({ type: "swap", cardId });
  }

  return (
    <>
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
    </>
  );
}
