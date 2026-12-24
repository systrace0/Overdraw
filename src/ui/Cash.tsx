import { drawCoins } from "../art/objects";
import { formatCash } from "./format";
import { PixelImage } from "./PixelImage";
import { PixelWords } from "./PixelText";

/** The player's money: a stack of coins that grows, and the amount. */
export function Cash({ amount }: { amount: number }) {
  const [number = "", currency = ""] = formatCash(amount).split(" ");
  const coins = Math.min(amount, 8);
  return (
    <div className="cash">
      <PixelImage id={`coins ${coins}`} draw={() => drawCoins(coins)} />
      <span className="sr-only" data-testid="cash">
        {formatCash(amount)}
      </span>
      <PixelWords text={number} look="money" />
      <PixelWords text={currency} look="label" />
    </div>
  );
}
