import React, { useState } from "react";
import { Popover, Button, Tooltip } from "antd";
import EmojiPicker, { EmojiStyle, type EmojiClickData } from "emoji-picker-react";

// Quick picks for Indian festivals & seasons. Any emoji can be chosen from the full picker.
const PRESETS: { emoji: string; label: string }[] = [
  { emoji: "🎁", label: "Gift (default)" },
  { emoji: "🎄", label: "Christmas" },
  { emoji: "🪔", label: "Diwali" },
  { emoji: "🐂", label: "Sankranti (Basavanna)" },
  { emoji: "🪁", label: "Sankranti kites" },
  { emoji: "🌾", label: "Pongal / Harvest" },
  { emoji: "🎨", label: "Holi" },
  { emoji: "🌙", label: "Eid / Ramadan" },
  { emoji: "🪷", label: "Durga Puja / Navratri" },
  { emoji: "🐘", label: "Ganesh Chaturthi" },
  { emoji: "🌸", label: "Ugadi / Spring" },
  { emoji: "💍", label: "Wedding season" },
  { emoji: "🎆", label: "New Year" },
  { emoji: "❤️", label: "Valentine's" },
  { emoji: "🇮🇳", label: "Independence / Republic Day" },
  { emoji: "🔥", label: "Hot deal" },
];

interface Props {
  value?: string;
  onChange?: (emoji: string) => void;
}

/** Antd-Form compatible emoji picker: festival presets + full WhatsApp-style picker. */
const OfferIconPicker: React.FC<Props> = ({ value = "🎁", onChange }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="d-flex align-items-center flex-wrap gap-2">
      <Popover
        open={open}
        onOpenChange={setOpen}
        trigger="click"
        placement="bottomLeft"
        content={
          <EmojiPicker
            onEmojiClick={(e: EmojiClickData) => { onChange?.(e.emoji); setOpen(false); }}
            emojiStyle={EmojiStyle.NATIVE}
            searchPlaceHolder="Search emoji (e.g. tree, lamp, bull)"
            lazyLoadEmojis
            width={340}
            height={400}
            previewConfig={{ showPreview: false }}
          />
        }
      >
        <Tooltip title="Pick any emoji">
          <Button style={{ width: 56, height: 56, fontSize: 30, lineHeight: 1, padding: 0 }} aria-label="Choose offer icon">
            {value || "🎁"}
          </Button>
        </Tooltip>
      </Popover>

      <div className="d-flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <Tooltip key={p.emoji} title={p.label}>
            <Button
              type={value === p.emoji ? "primary" : "text"}
              ghost={value === p.emoji}
              onClick={() => onChange?.(p.emoji)}
              style={{ fontSize: 20, width: 38, height: 38, padding: 0 }}
              aria-label={p.label}
            >
              {p.emoji}
            </Button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
};

export default OfferIconPicker;
