import { DITHER_STRENGTHS, useSettingsStore, type DitherStrength } from "../store/settingsStore";

const LABELS: Record<DitherStrength, string> = { off: "Aus", light: "Leicht", strong: "Stark" };

export function DitherSetting() {
  const { dither, setDither } = useSettingsStore();
  return (
    <label className="dither-setting">
      Dither{" "}
      <select
        value={dither}
        onChange={({ target }) => {
          const chosen = DITHER_STRENGTHS.find((strength) => strength === target.value);
          if (chosen) setDither(chosen);
        }}
      >
        {DITHER_STRENGTHS.map((strength) => (
          <option key={strength} value={strength}>
            {LABELS[strength]}
          </option>
        ))}
      </select>
    </label>
  );
}
