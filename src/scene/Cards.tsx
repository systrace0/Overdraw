import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import type { Group } from "three";
import type { Card } from "../engine/cards";
import type { HandValue } from "../engine/hand";
import { evaluateFor } from "../engine/rules";
import { useGameStore } from "../store/gameStore";
import { useMenuStore } from "../store/menuStore";
import { useSwapStore } from "../store/swapStore";
import { CardMesh } from "./CardMesh";
import {
  CARD_SIZE,
  DEALER_DECK,
  getDealerPose,
  getDeckPose,
  getHeldPose,
  getHeldStep,
  getOwnDeckPosition,
} from "./cardPoses";
import { getBackTexture } from "./cardTextures";
import { MenuCards } from "./MenuCards";
import { PixelLabel } from "./PixelLabel";
import { getEye, getHandTurn } from "./seatView";
import { polar, SEAT_ANGLES } from "./tableShape";

/** Both decks and all cards in play. The cards leave the table while the player is in the shop. */
export function Cards({ seat }: { seat: number }) {
  const isInShop = useGameStore(({ game }) => game.phase === "shop");
  const isHome = useMenuStore(({ menu }) => menu === "home");
  const angle = SEAT_ANGLES[seat] ?? 0;
  const ownDeck = useMemo(() => getOwnDeckPosition(seat), [seat]);
  return (
    <>
      <Deck position={DEALER_DECK} turn={-0.12} />
      <Deck position={ownDeck} turn={angle + 0.1} />
      {isHome && <MenuCards seat={seat} from={DEALER_DECK} />}
      {!isHome && !isInShop && (
        <>
          <DealerHand seat={seat} />
          <OwnHand seat={seat} />
        </>
      )}
    </>
  );
}

function DealerHand({ seat }: { seat: number }) {
  const { game, view } = useGameStore();
  const from = useMemo(() => getDeckPose(DEALER_DECK, -0.12), []);
  const cards = view.dealerCards;
  const angle = SEAT_ANGLES[seat] ?? 0;
  const left = Math.min(0.24 * cards.length, 1.15) + 0.32;
  const visible = cards.filter(({ faceDown }) => !faceDown).map(({ card }) => card);
  const total =
    visible.length > 0
      ? formatTotal(evaluateFor(game, "dealer", visible), view.outcome !== null)
      : "";
  const label = [total, visible.length < cards.length ? "?" : ""].filter(Boolean).join("+");
  return (
    <>
      {cards.map(({ card, faceDown }, i) => (
        <CardMesh
          key={card.id}
          card={card}
          from={from}
          getPose={() => getDealerPose(seat, i, cards.length, faceDown)}
        />
      ))}
      {label && (
        <PixelLabel
          text={label}
          position={[-Math.cos(angle) * left, 0.16, 0.3 + Math.sin(angle) * left]}
          turn={angle}
          scale={0.0095}
          size={30}
          color="#f0dfbd"
          shadow="#3d100c"
          depth={2}
          slant={0.12}
        />
      )}
    </>
  );
}

function OwnHand({ seat }: { seat: number }) {
  const { game, view } = useGameStore();
  const { isChoosing, markedId, mark, swap } = useSwapStore();
  const angle = SEAT_ANGLES[seat] ?? 0;
  const from = useMemo(
    () => getDeckPose(getOwnDeckPosition(seat), (SEAT_ANGLES[seat] ?? 0) + 0.1),
    [seat],
  );
  const cards: readonly Card[] = view.playerCards;
  // The dealer reveals the hole card as soon as the player's turn is over.
  const isTurnOver = view.dealerCards.length > 1 && !view.dealerCards.some((c) => c.faceDown);
  const total = formatTotal(evaluateFor(game, "player", cards), isTurnOver);
  const right =
    ((cards.length - 1) / 2) * getHeldStep(cards.length) + 0.15 + (total.length > 2 ? 0.05 : 0);
  const [x, , z] = polar(angle, 2.92);
  return (
    <>
      {cards.map((card, i) => (
        <CardMesh
          key={card.id}
          card={card}
          from={from}
          isFloating
          isMarked={isChoosing && markedId === card.id}
          getPose={(time) => getHeldPose(seat, i, cards.length, time)}
          onPick={isChoosing ? () => swap(card.id) : undefined}
          onMark={isChoosing ? (isMarked) => mark(isMarked ? card.id : null) : undefined}
        />
      ))}
      {cards.length > 0 && (
        <WithHand seat={seat}>
          <PixelLabel
            text={total}
            position={[x + Math.cos(angle) * right, 1.12, z - Math.sin(angle) * right]}
            turn={angle}
            scale={0.0036}
            size={30}
            color="#f7e6c2"
            shadow="#5e1510"
            depth={2}
            slant={0.12}
          />
        </WithHand>
      )}
    </>
  );
}

/** Moves its content along with the player's hand. */
function WithHand({ seat, children }: { seat: number; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    const eye = getEye(seat);
    const turn = getHandTurn(seat);
    group.current?.quaternion.copy(turn);
    group.current?.position.copy(eye).sub(eye.clone().applyQuaternion(turn));
  });
  return <group ref={group}>{children}</group>;
}

/** An ace that can still count 1 or 11 shows both totals, such as 7/17. */
function formatTotal({ total, isSoft, isComplete }: HandValue, isFinal: boolean): string {
  return isSoft && !isComplete && !isFinal ? `${total - 10}/${total}` : `${total}`;
}

const DECK_HEIGHT = 0.154;
const DECK_LAYERS = 5;
const LAYER_HEIGHT = DECK_HEIGHT / DECK_LAYERS;

/** A pile that looks a little uneven. A few thick layers are much cheaper to draw than cards. */
function Deck({ position, turn }: { position: readonly [number, number, number]; turn: number }) {
  return (
    <group position={[...position]} rotation-y={turn} scale={0.9}>
      {Array.from({ length: DECK_LAYERS }, (_, i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 2.1) * 0.007,
            (i + 0.5) * LAYER_HEIGHT,
            Math.cos(i * 1.3) * 0.007,
          ]}
          rotation-y={Math.sin(i * 1.9) * 0.02}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[CARD_SIZE.width, LAYER_HEIGHT - 0.003, CARD_SIZE.height]} />
          <meshStandardMaterial color="#cbb98f" />
        </mesh>
      ))}
      <mesh position-y={DECK_HEIGHT} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[CARD_SIZE.width, CARD_SIZE.height]} />
        <meshStandardMaterial map={getBackTexture()} roughness={0.8} />
      </mesh>
    </group>
  );
}
