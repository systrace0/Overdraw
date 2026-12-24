import { drawPixelText, type PixelTextStyle } from "../art/pixelText";
import { PixelImage } from "./PixelImage";

/** The kinds of lettering in the game. */
const LOOKS = {
  small: { size: 12, color: "#f0e0ba", isSmall: true },
  dim: { size: 12, color: "#c4aa7c", isSmall: true },
  label: { size: 14, color: "#ecd9ae" },
  title: { size: 17, color: "#f3e2ba", depth: 2, slant: 0.12 },
  action: { size: 16, color: "#f6e6c0", depth: 2, slant: 0.14 },
  neon: { size: 20, color: "#ff6a52", shadow: "#5c0f0b", depth: 2, slant: 0.16 },
  announcement: { size: 32, color: "#ff5a42", shadow: "#3f0907", depth: 3, slant: 0.16 },
  logo: { size: 62, color: "#ff5a42", shadow: "#3f0907", depth: 5, slant: 0.16 },
  menu: { size: 22, color: "#f6e6c0", depth: 2, slant: 0.14 },
  digits: { size: 26, color: "#ffb04c", shadow: "#5a2306" },
  money: { size: 20, color: "#ffcd68", shadow: "#5a3308", depth: 2 },
  effect: { size: 13, color: "#ffb04c", shadow: "#4a1a05", slant: 0.12 },
} satisfies Record<string, PixelTextStyle>;

export type TextLook = keyof typeof LOOKS;

/** Text as pixel art. Screen readers and tests get the real text. */
export function PixelText({ children, look = "small" }: { children: string; look?: TextLook }) {
  return (
    <span className="pixel-text">
      <span className="sr-only">{children}</span>
      <PixelWords text={children} look={look} />
    </span>
  );
}

/** Only the picture. One image per word, so that long text wraps like normal text. */
export function PixelWords({ text, look }: { text: string; look: TextLook }) {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word, i) => (
      <PixelImage key={i} id={`${look} ${word}`} draw={() => drawPixelText(word, LOOKS[look])} />
    ));
}
