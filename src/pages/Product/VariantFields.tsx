import React from "react";
import { Form, Input, InputNumber } from "antd";
import type { NamePath } from "antd/es/form/interface";
import ColorInput from "./ColorInput";

export const DEFAULT_VARIANT_COLOR = "Red";

// Colour / size / price / stock fields for a variant. `prefix` nests the
// values (e.g. ["firstVariant"]) when used inside the product form.
const VariantFields: React.FC<{ prefix?: (string | number)[] }> = ({ prefix = [] }) => {
  const n = (field: string): NamePath => [...prefix, field];
  return (
    <>
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <Form.Item label="Color" name={n("color")} rules={[{ required: true, message: "Please enter a color" }]}>
            <ColorInput placeholder="e.g., Maroon, or pick a shade" />
          </Form.Item>
        </div>
        <div className="col-12 col-md-6">
          <Form.Item label="Size" name={n("size")}>
            <Input placeholder="e.g., M (leave blank for Free Size)" size="large" />
          </Form.Item>
        </div>
      </div>
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <Form.Item label="MRP" name={n("mrp")} rules={[{ required: true, message: "Please enter MRP" }]}>
            <InputNumber className="w-100" size="large" min={1} />
          </Form.Item>
        </div>
        <div className="col-12 col-md-4">
          <Form.Item
            label="Selling Price"
            name={n("sellingPrice")}
            dependencies={[n("mrp")]}
            rules={[
              { required: true, message: "Please enter selling price" },
              ({ getFieldValue }) => ({
                validator: (_, v) =>
                  v == null || getFieldValue(n("mrp")) == null || v <= getFieldValue(n("mrp"))
                    ? Promise.resolve()
                    : Promise.reject(new Error("Selling price cannot be greater than MRP")),
              }),
            ]}
          >
            <InputNumber className="w-100" size="large" min={1} />
          </Form.Item>
        </div>
        <div className="col-12 col-md-4">
          <Form.Item label="Stock" name={n("stock")}>
            <InputNumber className="w-100" size="large" min={0} />
          </Form.Item>
        </div>
      </div>
    </>
  );
};

export default VariantFields;
