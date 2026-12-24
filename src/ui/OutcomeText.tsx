import type { HandOutcome } from "../engine/state";
import { formatNumber } from "./format";

export function OutcomeText({ outcome, isBust }: { outcome: HandOutcome | null; isBust: boolean }) {
  return (
    <div className="outcome" role="status">
      {outcome && (
        <>
          <strong>{describe(outcome, isBust)}</strong>
          {outcome.score > 0 && (
            <span>
              {outcome.chips} Chips × {formatNumber(outcome.mult)} = +{outcome.score}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function describe({ result, isNatural }: HandOutcome, isBust: boolean): string {
  if (isBust) return "Überkauft";
  if (result === "push") return "Unentschieden";
  if (result === "loss") return "Dealer gewinnt";
  return isNatural ? "Blackjack!" : "Gewonnen";
}
