import type { HandOutcome } from "../engine/state";

export function OutcomeText({ outcome, isBust }: { outcome: HandOutcome | null; isBust: boolean }) {
  return (
    <div className="outcome" role="status">
      {outcome && (
        <>
          <strong>{describe(outcome, isBust)}</strong>
          {outcome.score > 0 && (
            <span>
              {outcome.chips} chips × {outcome.mult} = +{outcome.score}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function describe({ result, isNatural }: HandOutcome, isBust: boolean): string {
  if (isBust) return "Bust";
  if (result === "push") return "Push";
  if (result === "loss") return "Dealer wins";
  return isNatural ? "Blackjack!" : "You win";
}
