import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Table, Button, Modal, Form, Input, InputNumber, Select, DatePicker, Switch,
  Tag, Popconfirm, Space, Segmented, message, Tooltip,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import {
  getOffers, createOffer, updateOffer, toggleOfferStatus, deleteOffer,
  type Offer, type OfferType, type OfferScope, type OfferPayload,
} from "../../services/offerApi";
import { getAdminProducts } from "../../services/productApi";
import { getAdminCategories, type Category } from "../../services/categoryApi";
import OfferIconPicker from "../../components/OfferIconPicker";

interface FormValues {
  icon: string;
  iconUrl?: string;
  title: string;
  description?: string;
  type: OfferType;
  value?: number;
  maxDiscountCap?: number | null;
  buyQty?: number;
  getQty?: number;
  appliesTo: OfferScope;
  products?: string[];
  category?: string;
  period: [Dayjs, Dayjs];
  isActive: boolean;
}

const flattenCategories = (cats: Category[], depth = 0): { value: string; label: string }[] =>
  cats.flatMap((c) => [
    { value: c._id, label: `${"— ".repeat(depth)}${c.name}` },
    ...flattenCategories(c.subcategories || [], depth + 1),
  ]);

const offerLabel = (o: Offer) =>
  o.type === "bogo" ? `Buy ${o.buyQty} Get ${o.getQty} Free`
  : o.type === "percentage" ? `${o.value}% off${o.maxDiscountCap ? ` (max ₹${o.maxDiscountCap})` : ""}`
  : `₹${o.value} off`;

const statusOf = (o: Offer) => {
  const now = dayjs();
  if (!o.isActive) return <Tag>Paused</Tag>;
  if (now.isBefore(o.startsAt)) return <Tag color="blue">Scheduled</Tag>;
  if (now.isAfter(o.endsAt)) return <Tag color="default">Expired</Tag>;
  return <Tag color="green">Live</Tag>;
};

const Offers: React.FC = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [saving, setSaving] = useState(false);
  const [productOpts, setProductOpts] = useState<{ value: string; label: string }[]>([]);
  const [categoryOpts, setCategoryOpts] = useState<{ value: string; label: string }[]>([]);
  const [form] = Form.useForm<FormValues>();
  const type = Form.useWatch("type", form);
  const appliesTo = Form.useWatch("appliesTo", form);
  const buyQty = Form.useWatch("buyQty", form);
  const getQty = Form.useWatch("getQty", form);
  const iconUrl = Form.useWatch("iconUrl", form);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOffers({ limit: 100 });
      setOffers(res.data.data.offers);
    } catch {
      message.error("Failed to load offers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    getAdminProducts({ status: "approved", limit: 1000 })
      .then((r) => setProductOpts(r.data.data.products.map((p: any) => ({ value: p._id, label: p.name }))))
      .catch(() => {});
    getAdminCategories()
      .then((r) => setCategoryOpts(flattenCategories(r.data.data.categories)))
      .catch(() => {});
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      icon: "🎁", iconUrl: "", type: "bogo", buyQty: 1, getQty: 1, appliesTo: "product", isActive: true,
      period: [dayjs().startOf("day"), dayjs().add(30, "day").endOf("day")],
    });
    setModalOpen(true);
  };

  const openEdit = (o: Offer) => {
    setEditing(o);
    form.resetFields();
    form.setFieldsValue({
      icon: o.icon || "🎁", iconUrl: o.iconUrl || "", title: o.title, description: o.description, type: o.type, value: o.value,
      maxDiscountCap: o.maxDiscountCap ?? undefined, buyQty: o.buyQty ?? 1, getQty: o.getQty ?? 1,
      appliesTo: o.appliesTo,
      products: [...(o.products || []).map((p) => p._id), ...(o.product ? [o.product._id] : [])],
      category: o.category?._id, period: [dayjs(o.startsAt), dayjs(o.endsAt)], isActive: o.isActive,
    });
    setModalOpen(true);
  };

  const onSubmit = async (v: FormValues) => {
    const payload: OfferPayload = {
      title: v.title.trim(),
      icon: v.icon || "🎁",
      iconUrl: v.iconUrl || "",
      description: v.description?.trim() || "",
      type: v.type,
      appliesTo: v.appliesTo,
      startsAt: v.period[0].toISOString(),
      endsAt: v.period[1].toISOString(),
      isActive: v.isActive,
      products: v.appliesTo === "product" ? v.products || [] : [],
      product: null,
      category: v.appliesTo === "category" ? v.category : null,
      ...(v.type === "bogo"
        ? { buyQty: v.buyQty, getQty: v.getQty }
        : { value: v.value, maxDiscountCap: v.type === "percentage" ? v.maxDiscountCap ?? null : null }),
    };
    setSaving(true);
    try {
      if (editing) await updateOffer(editing._id, payload);
      else await createOffer(payload);
      message.success(editing ? "Offer updated" : "Offer created");
      setModalOpen(false);
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Failed to save offer");
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<Offer> = useMemo(() => [
    {
      title: "Offer", dataIndex: "title",
      render: (_, o) => (
        <div>
          <div className="fw-semibold">{o.iconUrl
            ? <img src={o.iconUrl} alt="" style={{ width: 22, height: 22, objectFit: "contain", marginRight: 6, verticalAlign: "middle" }} />
            : <span style={{ fontSize: 18, marginRight: 6 }}>{o.icon || "🎁"}</span>}{o.title}</div>
          <Tag color={o.type === "bogo" ? "magenta" : "purple"} className="mt-1">{offerLabel(o)}</Tag>
        </div>
      ),
    },
    {
      title: "Applies to",
      render: (_, o) => {
        if (o.appliesTo === "sitewide") return "All products";
        if (o.appliesTo === "category") return <>Category: <b>{o.category?.name || "—"}</b></>;
        const list = [...(o.products || []), ...(o.product ? [o.product] : [])];
        return (
          <Tooltip title={list.map((p) => p.name).join(", ")}>
            {list.length === 1 ? list[0].name : `${list.length} products`}
          </Tooltip>
        );
      },
    },
    {
      title: "Period",
      render: (_, o) => `${dayjs(o.startsAt).format("DD MMM YYYY")} – ${dayjs(o.endsAt).format("DD MMM YYYY")}`,
    },
    { title: "Status", render: (_, o) => statusOf(o) },
    {
      title: "Active", width: 90,
      render: (_, o) => (
        <Switch
          checked={o.isActive}
          size="small"
          onChange={async () => {
            try { await toggleOfferStatus(o._id); load(); }
            catch { message.error("Failed to update status"); }
          }}
        />
      ),
    },
    {
      title: "", width: 100,
      render: (_, o) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => openEdit(o)} />
          <Popconfirm
            title="Delete this offer?"
            description="Customers will stop getting it immediately."
            okText="Delete" okButtonProps={{ danger: true }}
            onConfirm={async () => {
              try { await deleteOffer(o._id); message.success("Offer deleted"); load(); }
              catch { message.error("Failed to delete offer"); }
            }}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [load]);

  return (
    <div className="settings-card-surface p-4 bg-white border">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h3 className="card-inner-headline mb-1">Offers</h3>
          <p className="text-muted mb-0">
            Automatic offers — no code needed. Buy X Get Y, or a % / ₹ discount on chosen products, a category, or the whole store.
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New offer</Button>
      </div>

      <Table rowKey="_id" columns={columns} dataSource={offers} loading={loading} pagination={{ pageSize: 10 }} scroll={{ x: 800 }} />

      <Modal
        title={editing ? "Edit offer" : "New offer"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editing ? "Save" : "Create offer"}
        confirmLoading={saving}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={onSubmit}>
          <Form.Item name="type" label="Offer type">
            <Segmented
              block
              options={[
                { label: "Buy X Get Y Free", value: "bogo" },
                { label: "% off", value: "percentage" },
                { label: "₹ off", value: "flat" },
              ]}
            />
          </Form.Item>

          <Form.Item
            label="Icon (shown on the store with this offer)"
            extra="Pick a festival emoji, click the big button for any emoji, or upload your own image (square PNG/WebP with a transparent background looks best)."
          >
            <Form.Item name="icon" noStyle>
              <OfferIconPicker imageUrl={iconUrl} onImageChange={(u) => form.setFieldValue("iconUrl", u)} />
            </Form.Item>
            <Form.Item name="iconUrl" hidden><Input /></Form.Item>
          </Form.Item>

          <Form.Item name="title" label="Offer name (shown to customers)" rules={[{ required: true, min: 3, message: "At least 3 characters" }]}>
            <Input placeholder={type === "bogo" ? "e.g. Festive Buy 1 Get 1" : "e.g. Diwali 20% off"} maxLength={100} />
          </Form.Item>

          {type === "bogo" ? (
            <>
              <div className="row">
                <div className="col-6">
                  <Form.Item name="buyQty" label="Customer buys" rules={[{ required: true }]}>
                    <InputNumber min={1} max={20} addonAfter="items" style={{ width: "100%" }} />
                  </Form.Item>
                </div>
                <div className="col-6">
                  <Form.Item name="getQty" label="Gets free" rules={[{ required: true }]}>
                    <InputNumber min={1} max={20} addonAfter="items" style={{ width: "100%" }} />
                  </Form.Item>
                </div>
              </div>
              <p className="text-muted small mt-n2 mb-3">
                For every {(buyQty || 1) + (getQty || 1)} qualifying items in the cart, the {getQty || 1} cheapest
                {(getQty || 1) > 1 ? " are" : " is"} free. Items from all selected products count together.
              </p>
            </>
          ) : (
            <div className="row">
              <div className="col-6">
                <Form.Item
                  name="value"
                  label={type === "percentage" ? "Discount (%)" : "Discount (₹ per item)"}
                  rules={[{ required: true, message: "Enter a value" }]}
                >
                  <InputNumber min={1} max={type === "percentage" ? 100 : undefined} style={{ width: "100%" }} />
                </Form.Item>
              </div>
              {type === "percentage" && (
                <div className="col-6">
                  <Form.Item name="maxDiscountCap" label="Max saving per item (₹, optional)">
                    <InputNumber min={1} style={{ width: "100%" }} />
                  </Form.Item>
                </div>
              )}
            </div>
          )}

          <Form.Item name="appliesTo" label="Applies to">
            <Segmented
              block
              options={[
                { label: "Selected products", value: "product" },
                { label: "A category", value: "category" },
                { label: "All products", value: "sitewide" },
              ]}
            />
          </Form.Item>

          {appliesTo === "product" && (
            <Form.Item name="products" label="Products" rules={[{ required: true, message: "Pick at least one product" }]}>
              <Select
                mode="multiple"
                showSearch
                optionFilterProp="label"
                options={productOpts}
                placeholder="Search and pick products"
                maxTagCount="responsive"
              />
            </Form.Item>
          )}
          {appliesTo === "category" && (
            <Form.Item
              name="category"
              label="Category"
              rules={[{ required: true, message: "Pick a category" }]}
              extra="Products directly in this category."
            >
              <Select showSearch optionFilterProp="label" options={categoryOpts} placeholder="Pick a category" />
            </Form.Item>
          )}

          <Form.Item name="period" label="Runs from – to" rules={[{ required: true }]}>
            <DatePicker.RangePicker showTime={{ format: "HH:mm" }} format="DD MMM YYYY HH:mm" style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item name="description" label="Internal note (optional)">
            <Input.TextArea rows={2} maxLength={500} />
          </Form.Item>

          <Form.Item name="isActive" label="Active" valuePropName="checked" className="mb-0">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Offers;
