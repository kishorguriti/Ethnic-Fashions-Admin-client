import React, { useEffect } from "react";
import { AutoComplete, ColorPicker } from "antd";

// Free-form colour field: type any name ("Rani Pink"), pick a suggestion,
// or choose an exact shade with the picker (stored as hex, e.g. #C2185B).
interface ColorInputProps {
  value?: string;
  onChange?: (value: string | undefined) => void;
  options?: string[];
  placeholder?: string;
  /** Filled in when the field shows up empty (e.g. "Red"). */
  defaultColor?: string;
}

// Resolve what's typed (hex or a CSS colour name like "Red", "Maroon",
// "Rebecca Purple") to a hex for the swatch. Unknown names (e.g. "Rani Pink")
// return undefined and the swatch stays empty.
let ctx: CanvasRenderingContext2D | null | undefined;
const toSwatch = (v?: string): string | undefined => {
  const text = v?.trim();
  if (!text) return undefined;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text)) return text;
  const name = text.replace(/\s+/g, "").toLowerCase();
  if (!/^[a-z]+$/.test(name)) return undefined;
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return undefined;
  // An invalid colour leaves fillStyle unchanged, so test against two sentinels
  ctx.fillStyle = "#000001";
  ctx.fillStyle = name;
  const a = ctx.fillStyle;
  ctx.fillStyle = "#000002";
  ctx.fillStyle = name;
  return a === ctx.fillStyle ? a : undefined;
};

const ColorInput: React.FC<ColorInputProps> = ({ value, onChange, options = [], placeholder, defaultColor = "Red" }) => {
  // Pre-fill an empty field once when it mounts; clearing it afterwards is respected.
  useEffect(() => {
    if (!value && defaultColor) onChange?.(defaultColor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="d-flex gap-2 align-items-center">
      <AutoComplete
        value={value}
        onChange={(v) => onChange?.(v || undefined)}
        options={options.map((o) => ({ value: o }))}
        filterOption={(input, option) =>
          String(option?.value ?? "").toLowerCase().includes(input.toLowerCase())
        }
        placeholder={placeholder ?? "Type a colour or pick one"}
        className="custom-form-select flex-grow-1"
        size="large"
        allowClear
      />
      <ColorPicker
        size="large"
        value={toSwatch(value) ?? null}
        onChangeComplete={(c) => onChange?.(c.toHexString().toUpperCase())}
        disabledAlpha
      />
    </div>
  );
};

export default ColorInput;
