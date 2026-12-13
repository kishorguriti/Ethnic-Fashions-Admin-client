import React, { useCallback, useEffect, useState } from "react";
import { Avatar, DatePicker, Input, Select, Table, Tag, message } from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import {
  getAuditLogs,
  type ActivityLogEntry,
  type AuditLogQuery,
  type AuditLogResponse,
} from "../../services/adminApi";

const { RangePicker } = DatePicker;

const typeColors: Record<string, string> = {
  Product: "magenta",
  Category: "purple",
  Partner: "blue",
  Customer: "cyan",
  Coupon: "gold",
  Banner: "volcano",
  FAQ: "green",
  Return: "orange",
};

const AuditLogs: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AuditLogResponse | null>(null);
  const [query, setQuery] = useState<AuditLogQuery>({ page: 1, limit: 20 });
  const [searchText, setSearchText] = useState("");

  // Debounce the search box so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === (searchText || undefined) ? q : { ...q, search: searchText || undefined, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchText]);

  const load = useCallback(async (q: AuditLogQuery) => {
    setLoading(true);
    try {
      const res = await getAuditLogs(q);
      setData(res.data.data);
    } catch {
      message.error("Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(query);
  }, [query, load]);

  const updateFilter = (patch: Partial<AuditLogQuery>) => setQuery((q) => ({ ...q, ...patch, page: 1 }));

  const onDateChange = (range: null | (Dayjs | null)[]) =>
    updateFilter({
      from: range?.[0] ? range[0].startOf("day").toISOString() : undefined,
      to: range?.[1] ? range[1].endOf("day").toISOString() : undefined,
    });

  const onTableChange = (p: TablePaginationConfig) =>
    setQuery((q) => ({ ...q, page: p.current ?? 1, limit: p.pageSize ?? q.limit }));

  const columns: ColumnsType<ActivityLogEntry> = [
    {
      title: "Date & Time",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 190,
      render: (v: string) => (
        <div>
          <div>{dayjs(v).format("DD MMM YYYY")}</div>
          <div className="text-muted small">{dayjs(v).format("hh:mm:ss A")}</div>
        </div>
      ),
    },
    {
      title: "Admin",
      dataIndex: "adminName",
      key: "adminName",
      width: 220,
      render: (name: string) => (
        <div className="d-flex align-items-center gap-2">
          <Avatar size="small" className="admin-avatar-pink">
            {name?.charAt(0).toUpperCase() || "A"}
          </Avatar>
          <span>{name}</span>
        </div>
      ),
    },
    { title: "Action", dataIndex: "action", key: "action" },
    {
      title: "Type",
      dataIndex: "targetType",
      key: "targetType",
      width: 130,
      render: (t: string) => <Tag color={typeColors[t] || "default"}>{t}</Tag>,
    },
    { title: "Target", dataIndex: "targetName", key: "targetName", render: (v: string) => <strong>{v}</strong> },
  ];

  return (
    <div className="container-fluid p-0">
      <h1 className="main-title mb-1">Audit Logs</h1>
      <p className="text-muted mb-4">Every change made by admins and partners in the portal, newest first.</p>

      <div className="form-card-surface card-info-box p-4">
        <div className="row g-3 mb-4">
          <div className="col-12 col-lg-4">
            <Input.Search
              placeholder="Search admin, action or target"
              allowClear
              size="large"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-4 col-lg-2">
            <Select
              className="w-100"
              size="large"
              placeholder="All admins"
              allowClear
              showSearch
              optionFilterProp="label"
              value={query.adminId}
              onChange={(v) => updateFilter({ adminId: v })}
              options={(data?.filters.admins || []).map((a) => ({ value: a._id, label: a.name }))}
            />
          </div>
          <div className="col-12 col-md-4 col-lg-2">
            <Select
              className="w-100"
              size="large"
              placeholder="All types"
              allowClear
              value={query.targetType}
              onChange={(v) => updateFilter({ targetType: v })}
              options={(data?.filters.targetTypes || []).map((t) => ({ value: t, label: t }))}
            />
          </div>
          <div className="col-12 col-md-4 col-lg-4">
            <RangePicker
              className="w-100"
              size="large"
              format="DD MMM YYYY"
              disabledDate={(d) => d.isAfter(dayjs(), "day")}
              onChange={onDateChange}
            />
          </div>
        </div>

        <Table<ActivityLogEntry>
          rowKey="_id"
          loading={loading}
          columns={columns}
          dataSource={data?.items || []}
          onChange={onTableChange}
          scroll={{ x: 800 }}
          locale={{ emptyText: "No activity found." }}
          pagination={{
            current: data?.pagination.page ?? query.page,
            pageSize: data?.pagination.limit ?? query.limit,
            total: data?.pagination.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total, [start, end]) => `${start}-${end} of ${total} entries`,
          }}
        />
      </div>
    </div>
  );
};

export default AuditLogs;
