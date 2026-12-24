import { DITHER_STRENGTHS, useSettingsStore, type DitherStrength } from "../store/settingsStore";
import { PixelText } from "./PixelText";

const LABELS: Record<DitherStrength, string> = { off: "Aus", light: "Leicht", strong: "Stark" };

export function DitherSetting() {
  const { dither, setDither } = useSettingsStore();
  return (
    <fieldset className="dither-setting">
      <legend>
        <PixelText look="label">Dither</PixelText>
      </legend>
      {DITHER_STRENGTHS.map((strength) => (
        <label key={strength} className="plate">
          <input
            type="radio"
            name="dither"
            className="sr-only"
            checked={dither === strength}
            onChange={() => setDither(strength)}
          />
          <PixelText>{LABELS[strength]}</PixelText>
        </label>
      ))}
    </fieldset>
  );
}
