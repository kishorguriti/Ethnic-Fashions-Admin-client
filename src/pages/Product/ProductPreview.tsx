import React, { useLayoutEffect, useRef, useState } from "react";
import { Segmented, Tag } from "antd";
import { DesktopOutlined, MobileOutlined } from "@ant-design/icons";
import type { Asset } from "../../services/assetApi";

// Approximates the customer storefront (product card + product page) so admins
// can check how a product will look on desktop and mobile before saving.
// Layout mirrors Ethnic-Fashions-Customer-Client ProductCard / ProductDetail.

export interface PreviewVariant {
  color?: string;
  size?: string | null;
  mrp?: number;
  sellingPrice?: number;
  stock?: number;
}

export interface ProductPreviewData {
  name?: string;
  brand?: string;
  description?: string;
  tags?: string[];
  attributes?: Record<string, string | string[] | undefined>;
  variant?: PreviewVariant;
  media: Pick<Asset, "_id" | "url" | "resourceType">[];
}

const PINK = "#f209a2";

const formatPrice = (n?: number) => (n == null ? "—" : `₹${n.toLocaleString("en-IN")}`);

const discountOf = (v?: PreviewVariant) =>
  v?.mrp && v.sellingPrice && v.mrp > v.sellingPrice
    ? Math.round(((v.mrp - v.sellingPrice) / v.mrp) * 100)
    : 0;

const MediaView: React.FC<{ item?: ProductPreviewData["media"][number]; autoPlay?: boolean; controls?: boolean }> = ({
  item,
  autoPlay,
  controls,
}) => {
  if (!item) {
    return (
      <div style={{ width: "100%", height: "100%", background: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 13 }}>
        No image yet
      </div>
    );
  }
  if (item.resourceType === "video") {
    return (
      <video
        key={item._id}
        src={item.url}
        muted={autoPlay}
        autoPlay={autoPlay}
        loop={autoPlay}
        controls={controls}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: autoPlay ? "cover" : "contain", background: "#000", display: "block" }}
      />
    );
  }
  return <img src={item.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
};

const PreviewCard: React.FC<{ data: ProductPreviewData; compact: boolean }> = ({ data, compact }) => {
  const v = data.variant;
  const discount = discountOf(v);
  const tags = Object.values(data.attributes || {})
    .flatMap((x) => (Array.isArray(x) ? x : x ? [x] : []))
    .slice(0, 2);
  const outOfStock = v?.stock === 0;

  return (
    <div style={{ background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,.08)" }}>
      <div style={{ position: "relative", aspectRatio: "1 / 1.2", borderRadius: 16, overflow: "hidden" }}>
        <MediaView item={data.media[0]} autoPlay />
        <div style={{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          {discount > 0 && (
            <span style={{ background: "linear-gradient(90deg,#ff0055,#ff00aa)", color: "#fff", padding: "3px 10px", borderRadius: 20, fontSize: 10, fontWeight: 600 }}>
              {discount}% OFF
            </span>
          )}
          {outOfStock && (
            <span style={{ background: "#999", color: "#fff", padding: "3px 10px", borderRadius: 20, fontSize: 10 }}>Out of Stock</span>
          )}
        </div>
        <span style={{ position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#666" }}>
          ♡
        </span>
      </div>
      <div style={{ padding: compact ? 10 : 14 }}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 6 }}>
          {tags.map((t) => (
            <span key={t} style={{ fontSize: 10, background: "#fdf0f8", color: PINK, borderRadius: 10, padding: "1px 8px" }}>{t}</span>
          ))}
        </div>
        <div style={{ fontWeight: 500, fontSize: compact ? 13 : 15, lineHeight: 1.3, marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
          {data.name || "Product name"}
        </div>
        <div style={{ color: "#fadb14", fontSize: 11, marginBottom: 6 }}>☆☆☆☆☆ <span style={{ color: "#999" }}>(0)</span></div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontWeight: 700, color: PINK, fontSize: compact ? 14 : 16 }}>{formatPrice(v?.sellingPrice)}</span>
          {discount > 0 && <span style={{ textDecoration: "line-through", color: "#999", fontSize: 12 }}>{formatPrice(v?.mrp)}</span>}
        </div>
      </div>
    </div>
  );
};

const PreviewDetail: React.FC<{ data: ProductPreviewData; mobile: boolean }> = ({ data, mobile }) => {
  const [picked, setActive] = useState(0);
  const media = data.media;
  const active = picked < media.length ? picked : 0;
  const v = data.variant;
  const discount = discountOf(v);

  const gallery = (
    <div>
      <div style={{ aspectRatio: "1 / 1.1", borderRadius: 12, overflow: "hidden", background: "#fafafa" }}>
        <MediaView item={media[active]} controls />
      </div>
      {media.length > 1 && (
        <div style={{ display: "flex", gap: 8, marginTop: 10, overflowX: "auto" }}>
          {media.map((m, i) => (
            <div
              key={m._id}
              onClick={() => setActive(i)}
              style={{
                width: 56, height: 56, flex: "0 0 auto", borderRadius: 8, overflow: "hidden", cursor: "pointer",
                border: i === active ? `2px solid ${PINK}` : "1px solid #eee", position: "relative",
              }}
            >
              {m.resourceType === "video" ? (
                <>
                  <video src={m.url} muted preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", background: "#000" }} />
                  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 16 }}>▶</span>
                </>
              ) : (
                <img src={m.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const info = (
    <div>
      {data.brand && <div style={{ color: "#888", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>{data.brand}</div>}
      <h2 style={{ fontSize: mobile ? 20 : 26, fontWeight: 600, margin: "4px 0 12px" }}>{data.name || "Product name"}</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: mobile ? 22 : 26, fontWeight: 700, color: PINK }}>{formatPrice(v?.sellingPrice)}</span>
        {discount > 0 && (
          <>
            <span style={{ textDecoration: "line-through", color: "#999" }}>{formatPrice(v?.mrp)}</span>
            <Tag color="volcano">{discount}% OFF</Tag>
          </>
        )}
      </div>
      {v?.stock === 0 && <div style={{ color: "#d4380d", marginTop: 6, fontSize: 13 }}>Out of Stock</div>}
      <hr />
      <div style={{ fontSize: 13, marginBottom: 6 }}>Color: <strong>{v?.color || "—"}</strong></div>
      {v?.color && (
        <div
          title={v.color}
          style={{ width: 30, height: 30, borderRadius: "50%", background: v.color.toLowerCase(), border: `2px solid ${PINK}`, outline: "2px solid #fff", outlineOffset: -4, marginBottom: 14 }}
        />
      )}
      {v?.size && (
        <>
          <div style={{ fontSize: 13, marginBottom: 6 }}>Size: <strong>{v.size}</strong></div>
          <span style={{ display: "inline-block", padding: "6px 14px", border: `2px solid ${PINK}`, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
            {v.size}
          </span>
        </>
      )}
      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        <button type="button" style={{ flex: 1, padding: "12px 0", borderRadius: 10, border: "none", background: PINK, color: "#fff", fontWeight: 600 }}>
          Add to Cart
        </button>
        <button type="button" style={{ width: 48, borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontSize: 18 }}>♡</button>
      </div>
      {data.description && (
        <>
          <hr />
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Description</div>
          <p style={{ color: "#555", fontSize: 13, whiteSpace: "pre-line" }}>{data.description}</p>
        </>
      )}
      {Object.entries(data.attributes || {}).some(([, val]) => (Array.isArray(val) ? val.length : val)) && (
        <table style={{ fontSize: 13, width: "100%" }}>
          <tbody>
            {Object.entries(data.attributes || {})
              .filter(([, val]) => (Array.isArray(val) ? val.length : val))
              .map(([k, val]) => (
                <tr key={k}>
                  <td style={{ color: "#888", padding: "3px 12px 3px 0", textTransform: "capitalize", width: "40%" }}>{k}</td>
                  <td>{Array.isArray(val) ? val.join(", ") : val}</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return mobile ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{gallery}{info}</div>
  ) : (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>{gallery}{info}</div>
  );
};

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 11, fontWeight: 600, color: "#999", textTransform: "uppercase", letterSpacing: 1, margin: "4px 0 10px" }}>{children}</div>
);

// Renders children at a fixed design width and scales them down to fit the
// available width, so a full desktop/mobile layout fits in a side column.
const ScaledFrame: React.FC<{ designWidth: number; designHeight: number; children: React.ReactNode }> = ({
  designWidth,
  designHeight,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(designWidth);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.min(1, available / designWidth);
  return (
    <div ref={ref} style={{ width: "100%", height: designHeight * scale, overflow: "hidden" }}>
      <div style={{ width: designWidth, height: designHeight, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
};

const PHONE_W = 375;
const PHONE_H = 720;
const DESKTOP_W = 1280;
const DESKTOP_H = 900;

// Always-visible customer preview. Opens in Mobile view; switch with the icons.
const ProductPreview: React.FC<{ data: ProductPreviewData }> = ({ data }) => {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const mobile = device === "mobile";

  const page = (
    <div style={{ padding: mobile ? 14 : 32, fontFamily: "inherit" }}>
      <SectionLabel>Shop listing (product card)</SectionLabel>
      <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: mobile ? 10 : 20, marginBottom: 28 }}>
        <PreviewCard data={data} compact={mobile} />
        {/* Placeholder neighbours so the card is seen at its real size in a grid */}
        {Array.from({ length: mobile ? 1 : 3 }).map((_, i) => (
          <div key={i} style={{ borderRadius: 16, background: "repeating-linear-gradient(45deg,#fafafa,#fafafa 8px,#f3f3f3 8px,#f3f3f3 16px)", minHeight: 120 }} />
        ))}
      </div>
      <SectionLabel>Product page</SectionLabel>
      <PreviewDetail data={data} mobile={mobile} />
    </div>
  );

  return (
    <div className="form-card-surface card-info-box p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="card-inner-heading mb-0">Customer Preview</h3>
        <Segmented
          size="small"
          value={device}
          onChange={(v) => setDevice(v as "mobile" | "desktop")}
          options={[
            { value: "mobile", icon: <MobileOutlined />, title: "Mobile" },
            { value: "desktop", icon: <DesktopOutlined />, title: "Desktop" },
          ]}
        />
      </div>

      {mobile ? (
        <ScaledFrame designWidth={PHONE_W + 24} designHeight={PHONE_H + 40}>
          {/* Phone frame at a typical 375px viewport */}
          <div style={{ width: PHONE_W + 24, padding: 12, background: "#111", borderRadius: 40 }}>
            <div style={{ width: 80, height: 6, background: "#333", borderRadius: 3, margin: "2px auto 10px" }} />
            <div style={{ width: PHONE_W, height: PHONE_H, background: "#fff", borderRadius: 28, overflowY: "auto" }}>{page}</div>
          </div>
        </ScaledFrame>
      ) : (
        <ScaledFrame designWidth={DESKTOP_W} designHeight={DESKTOP_H + 26}>
          <div style={{ background: "#fff", borderRadius: 10, overflow: "hidden", border: "1px solid #e5e5e5" }}>
            <div style={{ background: "#e9e9ee", padding: "8px 12px", display: "flex", gap: 6 }}>
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
              ))}
            </div>
            <div style={{ height: DESKTOP_H, overflowY: "auto" }}>{page}</div>
          </div>
        </ScaledFrame>
      )}

      <div className="text-muted small text-center mt-2">
        Updates as you type. Approximate. Offers, reviews and final styling come from the live store.
      </div>
    </div>
  );
};

export default ProductPreview;
