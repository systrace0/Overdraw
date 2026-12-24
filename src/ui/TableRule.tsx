import { getTableRule } from "../engine/rules";
import { useGameStore } from "../store/gameStore";
import { PixelText } from "./PixelText";

/** The table rule as a neon sign on the wall. */
export function TableRule() {
  const { game } = useGameStore();
  const rule = getTableRule(game);
  if (!rule) return null;
  return (
    <section className="table-rule" aria-label="Tischregel">
      <strong>
        <PixelText look="neon">{rule.name}</PixelText>
      </strong>
      <PixelText>{rule.description}</PixelText>
    </section>
  );
}
