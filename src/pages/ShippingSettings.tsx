import React, { useEffect, useState } from "react";
import { Form, InputNumber, Switch, Input, Button, Alert, message } from "antd";
import { getStoreSettings, updateStoreSettings } from "../services/adminApi";

interface ShippingForm {
  freeShippingEnabled: boolean;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  announcementEnabled: boolean;
  announcementText?: string;
}

const inr = (n?: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

/** Settings → Shipping: free-delivery threshold, delivery fees, top announcement bar. */
const ShippingSettings: React.FC = () => {
  const [form] = Form.useForm<ShippingForm>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const values = Form.useWatch([], form) as Partial<ShippingForm> | undefined;

  useEffect(() => {
    getStoreSettings()
      .then((res) => {
        const s = res.data.data;
        form.setFieldsValue({
          freeShippingEnabled: s.freeShippingEnabled ?? true,
          freeShippingThreshold: s.freeShippingThreshold ?? 3000,
          standardShippingFee: s.standardShippingFee ?? 99,
          expressShippingFee: s.expressShippingFee ?? 199,
          announcementEnabled: s.announcementEnabled ?? true,
          announcementText: s.announcementText ?? "",
        });
      })
      .catch(() => message.error("Failed to load shipping settings."))
      .finally(() => setLoading(false));
  }, [form]);

  const onFinish = async (v: ShippingForm) => {
    setSaving(true);
    try {
      await updateStoreSettings({ ...v, announcementText: (v.announcementText || "").trim() });
      message.success("Shipping settings saved. Changes are live on the store.");
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Failed to save shipping settings.");
    } finally {
      setSaving(false);
    }
  };

  const autoText = values?.freeShippingEnabled
    ? `✨ Free Shipping on Orders Above ${inr(values?.freeShippingThreshold)}`
    : "";

  return (
    <div className="settings-card-surface p-4 bg-white border">
      <h3 className="card-inner-headline mb-1">Shipping &amp; Delivery</h3>
      <p className="text-muted mb-4">Applied to every new cart and order immediately.</p>

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} disabled={loading}>
        <Form.Item label="Free standard delivery above a minimum order value" name="freeShippingEnabled" valuePropName="checked">
          <Switch />
        </Form.Item>

        <div className="row">
          <div className="col-md-4">
            <Form.Item
              label="Free delivery on orders of at least (₹)"
              name="freeShippingThreshold"
              rules={[{ required: true, message: "Enter an amount" }]}
              extra="Order value after offers, before coupons."
            >
              <InputNumber min={0} step={100} style={{ width: "100%" }} size="large" disabled={!values?.freeShippingEnabled} />
            </Form.Item>
          </div>
          <div className="col-md-4">
            <Form.Item
              label="Standard delivery fee (₹)"
              name="standardShippingFee"
              rules={[{ required: true, message: "Enter a fee (0 for always free)" }]}
              extra="Charged when the order is below the free-delivery amount."
            >
              <InputNumber min={0} style={{ width: "100%" }} size="large" />
            </Form.Item>
          </div>
          <div className="col-md-4">
            <Form.Item
              label="Express delivery fee (₹)"
              name="expressShippingFee"
              rules={[{ required: true, message: "Enter a fee" }]}
              extra="Always charged when the customer picks Express."
            >
              <InputNumber min={0} style={{ width: "100%" }} size="large" />
            </Form.Item>
          </div>
        </div>

        <Alert
          type="info"
          showIcon
          className="mb-4"
          message={
            values?.freeShippingEnabled
              ? `Orders of ${inr(values?.freeShippingThreshold)} or more get free standard delivery. Below that, standard delivery costs ${inr(values?.standardShippingFee)}. Express is ${inr(values?.expressShippingFee)}.`
              : `Standard delivery always costs ${inr(values?.standardShippingFee)}. Express is ${inr(values?.expressShippingFee)}.`
          }
        />

        <h3 className="card-inner-headline mb-3 mt-2">Announcement bar</h3>
        <Form.Item label="Show the announcement bar at the top of the store" name="announcementEnabled" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item
          label="Announcement text"
          name="announcementText"
          extra={autoText ? `Leave empty to use: “${autoText}” (updates automatically with the amount).` : "Leave empty to hide the text."}
        >
          <Input maxLength={160} showCount placeholder={autoText || "e.g. ✨ Festive sale — Buy 1 Get 1 on selected sarees"} size="large" disabled={!values?.announcementEnabled} />
        </Form.Item>

        <Form.Item className="mb-0 mt-4">
          <Button type="primary" htmlType="submit" loading={saving} size="large" className="settings-save-brand-btn fw-semibold">
            Save Changes
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default ShippingSettings;
