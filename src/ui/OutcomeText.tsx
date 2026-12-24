import type { HandOutcome } from "../engine/state";
import { formatScore } from "./format";

export function OutcomeText({ outcome, isBust }: { outcome: HandOutcome | null; isBust: boolean }) {
  return (
    <div className="outcome" role="status">
      {outcome && (
        <>
          <strong>{describe(outcome, isBust)}</strong>
          {outcome.score > 0 && <span>{formatScore(outcome)}</span>}
        </>
      )}
    </div>
  );
}

function describe({ result, isNatural, isLostPush }: HandOutcome, isBust: boolean): string {
  if (isBust) return "Bust";
  if (isLostPush) return "Push geht an den Dealer";
  if (result === "push") return "Push";
  if (result === "loss") return "Dealer gewinnt";
  return isNatural ? "Blackjack!" : "Gewonnen";
}
