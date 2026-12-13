import React, { useEffect, useState } from "react";
import { Image, Tooltip, Upload, message } from "antd";
import type { UploadProps } from "antd";
import {
  CloseOutlined,
  LeftOutlined,
  LoadingOutlined,
  PlusOutlined,
  RightOutlined,
  StarFilled,
  StarOutlined,
  VideoCameraAddOutlined,
} from "@ant-design/icons";
import { uploadImageAsset, uploadVideoAsset, type Asset } from "../../services/assetApi";

export const MAX_VIDEO_MB = 150;

// Upload images/videos for a variant. Assets are uploaded straight away and
// only their ids are saved with the variant. The first item is the thumbnail
// shown on customer product cards.
interface Props {
  value: Asset[];
  onChange: React.Dispatch<React.SetStateAction<Asset[]>>;
  onBusyChange?: (busy: boolean) => void;
}

const errMsg = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

const VariantMediaUploader: React.FC<Props> = ({ value: media, onChange: setMedia, onBusyChange }) => {
  const [uploadingImages, setUploadingImages] = useState(0);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const busy = uploadingImages > 0 || uploadingVideo;

  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  const uploadImage = async (file: File) => {
    setUploadingImages((n) => n + 1);
    try {
      const res = await uploadImageAsset(file, "products");
      setMedia((prev) => [...prev, res.data.data.asset]);
    } catch (err) {
      message.error(errMsg(err, `Upload failed: ${file.name}`));
    } finally {
      setUploadingImages((n) => n - 1);
    }
  };

  const uploadVideo = async (file: File) => {
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      message.error(`Video must be smaller than ${MAX_VIDEO_MB} MB`);
      return;
    }
    setUploadingVideo(true);
    try {
      const res = await uploadVideoAsset(file, "products");
      setMedia((prev) => [...prev, res.data.data.asset]);
      message.success("Video uploaded");
    } catch (err) {
      message.error(errMsg(err, "Video upload failed"));
    } finally {
      setUploadingVideo(false);
    }
  };

  const imageProps: UploadProps = {
    showUploadList: false,
    multiple: true,
    accept: "image/jpeg,image/png,image/webp",
    beforeUpload: (file) => { uploadImage(file); return false; },
  };

  const videoProps: UploadProps = {
    showUploadList: false,
    accept: "video/mp4,video/webm,video/quicktime,video/x-msvideo",
    disabled: uploadingVideo,
    beforeUpload: (file) => { uploadVideo(file); return false; },
  };

  const move = (from: number, to: number) =>
    setMedia((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  const remove = (id: string) => setMedia((prev) => prev.filter((m) => m._id !== id));

  // Drag-and-drop reordering (native HTML5 DnD)
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const iconBtn: React.CSSProperties = {
    width: 24, height: 24, borderRadius: "50%", border: "none", padding: 0, cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
    background: "rgba(255,255,255,.92)", boxShadow: "0 1px 3px rgba(0,0,0,.25)", fontSize: 12, color: "#333",
  };

  return (
    <div>
      <style>{`
        .vmu-tile .vmu-hover { opacity: 0; transition: opacity .15s; }
        .vmu-tile:hover .vmu-hover, .vmu-tile:focus-within .vmu-hover { opacity: 1; }
      `}</style>
      <div className="d-flex flex-wrap gap-3">
        {media.map((m, i) => {
          const isThumb = i === 0;
          return (
            <div
              key={m._id}
              className="vmu-tile"
              draggable
              onDragStart={(e) => { setDragIndex(i); e.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(e) => { e.preventDefault(); if (overIndex !== i) setOverIndex(i); }}
              onDragLeave={() => setOverIndex((o) => (o === i ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== i) move(dragIndex, i);
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
              style={{
                position: "relative", width: 104, height: 104, borderRadius: 10, cursor: "grab",
                opacity: dragIndex === i ? 0.4 : 1,
                boxShadow: isThumb ? "0 0 0 3px #f209a2" : overIndex === i && dragIndex !== null ? "0 0 0 2px #1677ff" : "0 0 0 1px #e5e5e5",
              }}
            >
              <div style={{ width: "100%", height: "100%", borderRadius: 10, overflow: "hidden" }}>
                {m.resourceType === "video" ? (
                  <video src={m.url} muted preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", background: "#000", display: "block" }} />
                ) : (
                  <Image src={m.url} alt="variant" width={104} height={104} style={{ objectFit: "cover" }} preview={{ mask: "Zoom" }} />
                )}
              </div>

              {/* Star: thumbnail indicator + setter */}
              <Tooltip title={isThumb ? "Thumbnail (shown on product cards)" : "Set as thumbnail"}>
                <button
                  type="button"
                  aria-label={isThumb ? "Thumbnail" : "Set as thumbnail"}
                  onClick={() => !isThumb && move(i, 0)}
                  className={isThumb ? undefined : "vmu-hover"}
                  style={{ ...iconBtn, position: "absolute", top: 6, left: 6, color: isThumb ? "#fff" : "#f209a2", background: isThumb ? "#f209a2" : iconBtn.background, cursor: isThumb ? "default" : "pointer" }}
                >
                  {isThumb ? <StarFilled /> : <StarOutlined />}
                </button>
              </Tooltip>

              {/* Position / type badge */}
              <span
                style={{
                  position: "absolute", bottom: 6, left: 6, pointerEvents: "none",
                  background: "rgba(0,0,0,.6)", color: "#fff", fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 4,
                }}
              >
                {m.resourceType === "video" ? "▶ " : ""}{i + 1}
              </span>

              {/* Hover: move left / right */}
              {media.length > 1 && (
                <div className="vmu-hover" style={{ position: "absolute", bottom: 6, right: 6, display: "flex", gap: 4 }}>
                  {i > 0 && (
                    <button type="button" aria-label="Move left" style={iconBtn} onClick={() => move(i, i - 1)}>
                      <LeftOutlined />
                    </button>
                  )}
                  {i < media.length - 1 && (
                    <button type="button" aria-label="Move right" style={iconBtn} onClick={() => move(i, i + 1)}>
                      <RightOutlined />
                    </button>
                  )}
                </div>
              )}

              <Tooltip title="Remove">
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => remove(m._id)}
                  style={{ ...iconBtn, position: "absolute", top: -8, right: -8, background: "#ff4d4f", color: "#fff", width: 22, height: 22 }}
                >
                  <CloseOutlined style={{ fontSize: 10 }} />
                </button>
              </Tooltip>
            </div>
          );
        })}
        <Upload {...imageProps} listType="picture-card">
          <div>
            {uploadingImages > 0 ? <LoadingOutlined /> : <PlusOutlined />}
            <div className="mt-1">Image</div>
          </div>
        </Upload>
        <Upload {...videoProps} listType="picture-card">
          <div>
            {uploadingVideo ? <LoadingOutlined /> : <VideoCameraAddOutlined />}
            <div className="mt-1">{uploadingVideo ? "Uploading…" : "Video"}</div>
          </div>
        </Upload>
      </div>
      <div className="text-muted small mt-2">
        <StarFilled style={{ color: "#f209a2" }} /> marks the thumbnail shown on product cards. Drag to reorder, or hover a
        tile and click its star. Images: JPEG/PNG/WebP up to 5 MB · Videos: MP4/WebM/MOV/AVI up to {MAX_VIDEO_MB} MB.
      </div>
    </div>
  );
};

export default VariantMediaUploader;
