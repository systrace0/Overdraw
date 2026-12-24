import { getTableRule } from "../engine/rules";
import { useGameStore } from "../store/gameStore";

export function TableRule() {
  const { game } = useGameStore();
  const rule = getTableRule(game);
  if (!rule) return null;
  return (
    <section className="table-rule" aria-label="Tischregel">
      <strong>Tischregel: {rule.name}</strong>
      <p>{rule.description}</p>
    </section>
  );
}
