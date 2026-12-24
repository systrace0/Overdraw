import { useState } from "react";
import { evaluateFor } from "../engine/rules";
import { useGameStore } from "../store/gameStore";
import { Controls } from "./Controls";
import { HandView } from "./HandView";
import { OutcomeText } from "./OutcomeText";
import { TableEnd } from "./TableEnd";
import { TableRule } from "./TableRule";

export function TableScreen() {
  const { game, view, act } = useGameStore();
  const [isSwapping, setIsSwapping] = useState(false);

  const dealerCards = view.dealerCards.map(({ card, faceDown }) => (faceDown ? null : card));
  const visibleDealerCards = dealerCards.filter((card) => card !== null);
  const isTableOver = ["tableCleared", "runWon", "runLost"].includes(game.phase);

  function swap(cardId: string) {
    setIsSwapping(false);
    act({ type: "swap", cardId });
  }

  return (
    <>
      <TableRule />
      <section className="hands">
        <HandView
          name="Dealer"
          label="Hand des Dealers"
          cards={dealerCards}
          value={evaluateFor(game, "dealer", visibleDealerCards)}
        />
        <OutcomeText outcome={view.outcome} isBust={view.isBust} />
        <HandView
          name="Du"
          label="Deine Hand"
          cards={view.playerCards}
          value={evaluateFor(game, "player", view.playerCards)}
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
