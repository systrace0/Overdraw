import { evaluateFor } from "../engine/rules";
import { useGameStore } from "../store/gameStore";
import { Controls } from "./Controls";
import { HandDescription } from "./HandDescription";
import { OutcomeText } from "./OutcomeText";
import { ScoreBoard } from "./ScoreBoard";
import { TableEnd } from "./TableEnd";
import { TableRule } from "./TableRule";

export function TableScreen() {
  const { game, view } = useGameStore();
  const dealerCards = view.dealerCards.map(({ card, faceDown }) => (faceDown ? null : card));
  const visibleDealerCards = dealerCards.filter((card) => card !== null);
  const isTableOver = ["tableCleared", "runWon", "runLost"].includes(game.phase);

  return (
    <>
      <TableRule />
      <HandDescription
        name="Dealer"
        label="Hand des Dealers"
        cards={dealerCards}
        value={evaluateFor(game, "dealer", visibleDealerCards)}
      />
      <HandDescription
        name="Du"
        label="Deine Hand"
        cards={view.playerCards}
        value={evaluateFor(game, "player", view.playerCards)}
      />
      <OutcomeText outcome={view.outcome} isBust={view.isBust} />
      <ScoreBoard />
      {isTableOver ? <TableEnd /> : <Controls />}
    </>
  );
}
