import React, { useEffect, useState } from "react";
import { Modal, Form, Button, message } from "antd";
import {
  addVariant,
  updateVariant,
  type ProductVariant,
} from "../../services/productApi";
import type { Asset } from "../../services/assetApi";
import VariantFields, { DEFAULT_VARIANT_COLOR } from "./VariantFields";
import VariantMediaUploader from "./VariantMediaUploader";

interface AddVariantModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (variant: ProductVariant) => void;
  productId: string;
  editingVariant?: ProductVariant | null;
}

interface FormValues {
  color: string;
  size?: string;
  mrp: number;
  sellingPrice: number;
  stock?: number;
}

const AddVariantModal: React.FC<AddVariantModalProps> = ({
  open,
  onClose,
  onSuccess,
  productId,
  editingVariant = null,
}) => {
  const [form] = Form.useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [media, setMedia] = useState<Asset[]>([]);

  const isEdit = !!editingVariant;

  useEffect(() => {
    if (!open) return;

    if (editingVariant) {
      form.setFieldsValue({
        color: editingVariant.color,
        size: editingVariant.size || undefined,
        mrp: editingVariant.mrp,
        sellingPrice: editingVariant.sellingPrice,
        stock: editingVariant.stock,
      });
      setMedia(editingVariant.media || []);
    } else {
      form.resetFields();
      form.setFieldsValue({ color: DEFAULT_VARIANT_COLOR });
      setMedia([]);
    }
  }, [open, editingVariant, form]);

  const handleFinish = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        color: values.color,
        size: values.size,
        mrp: values.mrp,
        sellingPrice: values.sellingPrice,
        stock: values.stock,
        media: media.map((m) => m._id),
      };

      if (isEdit && editingVariant) {
        const res = await updateVariant(productId, editingVariant._id, payload);
        message.success(res.data.message);
        onSuccess(res.data.data.variant);
      } else {
        const res = await addVariant(productId, payload);
        message.success(res.data.message);
        onSuccess(res.data.data.variant);
      }
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "An error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={600}
      destroyOnClose
    >
      <div className="modal-inner-content py-2">
        <h2 className="modal-headline mb-4">{isEdit ? "Edit Variant" : "Add Variant"}</h2>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
          autoComplete="off"
        >
          <VariantFields />

          <Form.Item label="Images & Videos">
            <VariantMediaUploader value={media} onChange={setMedia} onBusyChange={setBusy} />
          </Form.Item>

          <Form.Item className="mb-0 mt-3">
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              disabled={busy}
              className="brand-submit-action-btn w-100 d-flex align-items-center justify-content-center"
              size="large"
            >
              {isEdit ? "Save Changes" : "Add Variant"}
            </Button>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};

export default AddVariantModal;
