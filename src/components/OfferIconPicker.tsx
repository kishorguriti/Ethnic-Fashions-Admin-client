import React, { useState } from "react";
import { Popover, Button, Tooltip, Upload, message } from "antd";
import { UploadOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import { uploadImageAsset } from "../services/assetApi";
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
  /** Uploaded image icon; when set it replaces the emoji on the store */
  imageUrl?: string;
  onImageChange?: (url: string) => void;
}

const MAX_MB = 2;

/** Antd-Form compatible emoji picker: festival presets + full WhatsApp-style picker. */
const OfferIconPicker: React.FC<Props> = ({ value = "🎁", onChange, imageUrl, onImageChange }) => {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Picking an emoji clears any uploaded image so the choice is unambiguous.
  const pickEmoji = (e: string) => { onChange?.(e); onImageChange?.(""); };

  const upload = async (file: File) => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      message.error("Use a PNG, JPEG or WebP image");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      message.error(`Image must be under ${MAX_MB} MB`);
      return;
    }
    setUploading(true);
    try {
      const res = await uploadImageAsset(file, "offers");
      onImageChange?.(res.data.data.asset.url);
      message.success("Icon uploaded");
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="d-flex align-items-center flex-wrap gap-2">
      <Popover
        open={open}
        onOpenChange={setOpen}
        trigger="click"
        placement="bottomLeft"
        content={
          <EmojiPicker
            onEmojiClick={(e: EmojiClickData) => { pickEmoji(e.emoji); setOpen(false); }}
            emojiStyle={EmojiStyle.NATIVE}
            searchPlaceHolder="Search emoji (e.g. tree, lamp, bull)"
            lazyLoadEmojis
            width={340}
            height={400}
            previewConfig={{ showPreview: false }}
          />
        }
      >
        <Tooltip title={imageUrl ? "Using uploaded image — click to pick an emoji instead" : "Pick any emoji"}>
          <Button style={{ width: 56, height: 56, fontSize: 30, lineHeight: 1, padding: 0, overflow: "hidden" }} aria-label="Choose offer icon">
            {imageUrl
              ? <img src={imageUrl} alt="Offer icon" style={{ width: 44, height: 44, objectFit: "contain" }} />
              : value || "🎁"}
          </Button>
        </Tooltip>
      </Popover>

      <div className="d-flex flex-column gap-1">
        <Upload
          accept="image/png,image/jpeg,image/webp"
          showUploadList={false}
          beforeUpload={(f) => { upload(f); return false; }}
          disabled={uploading}
        >
          <Button icon={uploading ? <LoadingOutlined /> : <UploadOutlined />} disabled={uploading}>
            {imageUrl ? "Replace image" : "Upload image"}
          </Button>
        </Upload>
        {imageUrl && (
          <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => onImageChange?.("")}>
            Remove image
          </Button>
        )}
      </div>

      <div className="d-flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <Tooltip key={p.emoji} title={p.label}>
            <Button
              type={!imageUrl && value === p.emoji ? "primary" : "text"}
              ghost={!imageUrl && value === p.emoji}
              onClick={() => pickEmoji(p.emoji)}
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
