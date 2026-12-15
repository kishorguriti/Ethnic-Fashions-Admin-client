import React, { useEffect, useMemo, useState } from "react";
import { Button, Switch, Modal, Alert, Empty, Skeleton, Input, Tooltip, Tag, message } from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  ExclamationCircleOutlined,
  SearchOutlined,
  RightOutlined,
  AppstoreOutlined,
  PictureOutlined,
} from "@ant-design/icons";
import AddCategoryModal from "./AddCategoryModal";
import {
  getAdminCategories,
  deleteCategory,
  toggleCategoryStatus,
  reorderCategory,
  type Category,
} from "../../services/categoryApi";

// Small square thumbnail, or a neutral placeholder when the category has no image.
const Thumb: React.FC<{ cat: Category; size?: number }> = ({ cat, size = 48 }) =>
  cat.image?.url ? (
    <img src={cat.image.url} alt="" className="cat-thumb" style={{ width: size, height: size }} />
  ) : (
    <div className="cat-thumb cat-thumb--empty" style={{ width: size, height: size }}>
      <PictureOutlined />
    </div>
  );

const CategoriesManagement: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [modalParentId, setModalParentId] = useState<string | null>(null);
  const [modalParentName, setModalParentName] = useState<string | undefined>(undefined);

  const fetchCategories = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const res = await getAdminCategories();
      setCategories(res.data.data.categories);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(true);
  }, []);

  // ── Derived data ──────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const subs = categories.flatMap((c) => c.subcategories || []);
    const inactive = [...categories, ...subs].filter((c) => !c.isActive).length;
    return { categories: categories.length, subcategories: subs.length, inactive };
  }, [categories]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!q) return categories;
    return categories
      .map((c) => {
        const selfMatch = c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
        const subs = (c.subcategories || []).filter((s) => s.name.toLowerCase().includes(q));
        return selfMatch ? c : subs.length ? { ...c, subcategories: subs } : null;
      })
      .filter(Boolean) as Category[];
  }, [categories, q]);

  // While searching, open every matching category so hits are visible.
  const isOpen = (id: string) => (q ? true : expanded.has(id));
  const toggleOpen = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allOpen = categories.length > 0 && categories.every((c) => expanded.has(c._id));

  // ── Modal handlers ────────────────────────────────────────────────────────
  const openAddCategory = () => {
    setEditingCategory(null);
    setModalParentId(null);
    setModalParentName(undefined);
    setModalOpen(true);
  };

  const openAddSubcategory = (cat: Category) => {
    setEditingCategory(null);
    setModalParentId(cat._id);
    setModalParentName(cat.name);
    setModalOpen(true);
  };

  const openEdit = (cat: Category, parentId: string | null) => {
    setEditingCategory(cat);
    setModalParentId(parentId);
    setModalParentName(undefined);
    setModalOpen(true);
  };

  const onSuccess = () => {
    setModalOpen(false);
    if (modalParentId) setExpanded((prev) => new Set(prev).add(modalParentId));
    fetchCategories();
  };

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleDelete = (cat: Category, isSub: boolean) => {
    const subCount = cat.subcategories?.length ?? 0;
    Modal.confirm({
      title: `Delete “${cat.name}”?`,
      icon: <ExclamationCircleOutlined className="text-danger" />,
      content: isSub
        ? "Products in this subcategory will no longer appear under it on the store."
        : subCount
          ? `Its ${subCount} subcategor${subCount === 1 ? "y" : "ies"} will be removed too.`
          : "This category will be removed from the store.",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          const res = await deleteCategory(cat._id);
          message.success(res.data.message);
          fetchCategories();
        } catch (err: any) {
          message.error(err?.response?.data?.message || "Failed to delete category.");
        }
      },
    });
  };

  const handleToggleStatus = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await toggleCategoryStatus(id);
      message.success(res.data.message);
      await fetchCategories();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const current = categories[index];
    const target = categories[targetIndex];
    setMovingId(current._id);
    try {
      await Promise.all([
        reorderCategory(current._id, target.displayOrder),
        reorderCategory(target._id, current.displayOrder),
      ]);
      await fetchCategories();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Failed to reorder categories.");
    } finally {
      setMovingId(null);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="categories-management-wrapper container-fluid p-4">
        {/* Header */}
        <div className="cat-page-header d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
          <div>
            <h1 className="section-main-title mb-1">Categories</h1>
            <p className="section-sub-desc text-muted mb-0">
              Organise how products are grouped in the store menu. Order here is the order customers see.
            </p>
          </div>
          <Button type="primary" icon={<PlusOutlined />} className="add-category-brand-btn" onClick={openAddCategory}>
            Add Category
          </Button>
        </div>

        {/* Stats + search */}
        <div className="cat-toolbar d-flex flex-column flex-lg-row gap-3 align-items-stretch align-items-lg-center mb-4">
          <div className="cat-stats d-flex gap-3 flex-wrap">
            <div className="cat-stat"><span className="cat-stat-num">{stats.categories}</span><span>Categories</span></div>
            <div className="cat-stat"><span className="cat-stat-num">{stats.subcategories}</span><span>Subcategories</span></div>
            <div className={`cat-stat ${stats.inactive ? "cat-stat--warn" : ""}`}>
              <span className="cat-stat-num">{stats.inactive}</span><span>Hidden</span>
            </div>
          </div>
          <div className="d-flex gap-2 ms-lg-auto">
            <Input
              allowClear
              prefix={<SearchOutlined className="text-muted" />}
              placeholder="Search categories & subcategories"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="cat-search"
            />
            {!q && categories.length > 0 && (
              <Button
                onClick={() => setExpanded(allOpen ? new Set() : new Set(categories.map((c) => c._id)))}
              >
                {allOpen ? "Collapse all" : "Expand all"}
              </Button>
            )}
          </div>
        </div>

        {error && (
          <Alert
            type="error"
            message={error}
            showIcon
            className="mb-4"
            action={<Button size="small" onClick={() => fetchCategories(true)}>Retry</Button>}
          />
        )}

        {loading ? (
          <div className="cat-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="cat-row p-3"><Skeleton avatar active paragraph={{ rows: 1 }} /></div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          !error && (
            <div className="cat-empty">
              <AppstoreOutlined className="cat-empty-icon" />
              <h4>No categories yet</h4>
              <p className="text-muted">Create your first category, then add subcategories inside it.</p>
              <Button type="primary" icon={<PlusOutlined />} className="add-category-brand-btn" onClick={openAddCategory}>
                Add Category
              </Button>
            </div>
          )
        ) : visible.length === 0 ? (
          <Empty description={`No categories match “${query}”`} className="py-5" />
        ) : (
          <div className="cat-list">
            {visible.map((cat) => {
              const index = categories.findIndex((c) => c._id === cat._id);
              const open = isOpen(cat._id);
              const subs = cat.subcategories || [];
              const total = categories[index]?.subcategories?.length ?? subs.length;
              return (
                <div key={cat._id} className={`cat-row ${open ? "is-open" : ""} ${cat.isActive ? "" : "is-inactive"}`}>
                  {/* Category header row */}
                  <div className="cat-row-head" onClick={() => toggleOpen(cat._id)}>
                    <RightOutlined className="cat-chevron" />
                    <Thumb cat={cat} />
                    <div className="cat-row-info">
                      <div className="cat-row-title">
                        {cat.name}
                        {!cat.isActive && <Tag className="ms-2 cat-hidden-tag">Hidden</Tag>}
                      </div>
                      <div className="cat-row-meta">
                        /{cat.slug} · {total} subcategor{total === 1 ? "y" : "ies"}
                      </div>
                    </div>

                    {/* Controls — stop clicks from toggling the row */}
                    <div className="cat-row-actions" onClick={(e) => e.stopPropagation()}>
                      {!q && (
                        <div className="cat-order">
                          <Tooltip title="Move up">
                            <Button type="text" size="small" icon={<ArrowUpOutlined />}
                              disabled={index === 0 || movingId !== null}
                              onClick={() => handleMove(index, "up")} />
                          </Tooltip>
                          <Tooltip title="Move down">
                            <Button type="text" size="small" icon={<ArrowDownOutlined />}
                              disabled={index === categories.length - 1 || movingId !== null}
                              onClick={() => handleMove(index, "down")} />
                          </Tooltip>
                        </div>
                      )}
                      <Tooltip title={cat.isActive ? "Visible on store — click to hide" : "Hidden — click to show"}>
                        <Switch size="small" checked={cat.isActive} loading={togglingId === cat._id}
                          onChange={() => handleToggleStatus(cat._id)} />
                      </Tooltip>
                      <Tooltip title="Edit">
                        <Button type="text" icon={<EditOutlined />} onClick={() => openEdit(cat, null)} />
                      </Tooltip>
                      <Tooltip title="Delete">
                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(cat, false)} />
                      </Tooltip>
                    </div>
                  </div>

                  {/* Subcategories */}
                  {open && (
                    <div className="cat-row-body">
                      {subs.length === 0 ? (
                        <p className="text-muted small mb-3">No subcategories yet.</p>
                      ) : (
                        <div className="sub-grid">
                          {subs.map((sub) => (
                            <div key={sub._id} className={`sub-tile ${sub.isActive ? "" : "is-inactive"}`}>
                              <Thumb cat={sub} size={40} />
                              <div className="sub-tile-info">
                                <div className="sub-tile-name" title={sub.name}>{sub.name}</div>
                                <div className="sub-tile-meta">{sub.isActive ? "Visible" : "Hidden"}</div>
                              </div>
                              <div className="sub-tile-actions">
                                <Switch size="small" checked={sub.isActive} loading={togglingId === sub._id}
                                  onChange={() => handleToggleStatus(sub._id)} />
                                <Tooltip title="Edit">
                                  <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(sub, cat._id)} />
                                </Tooltip>
                                <Tooltip title="Delete">
                                  <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(sub, true)} />
                                </Tooltip>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <Button type="dashed" icon={<PlusOutlined />} className="add-sub-dashed-btn" onClick={() => openAddSubcategory(cat)}>
                        Add subcategory to {cat.name}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AddCategoryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={onSuccess}
        editingCategory={editingCategory}
        parentId={modalParentId}
        parentName={modalParentName}
      />
    </>
  );
};

export default CategoriesManagement;
