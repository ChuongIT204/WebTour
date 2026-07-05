import { Database, Edit, MapPin, Plus, Search, Tags, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminMasterDataApi } from "../../api/adminMasterDataApi";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import Select from "../../components/common/Select";
import Textarea from "../../components/common/Textarea";
import { getErrorMessage, getItems, getPagination } from "../../utils/apiResponse";

const TABS = [
  { key: "categories", label: "Danh mục tour", icon: Tags },
  { key: "regions", label: "Khu vực", icon: MapPin },
  { key: "destinations", label: "Địa điểm", icon: Database },
];

const INITIAL_FORM = {
  ten_danh_muc: "",
  ten_khu_vuc: "",
  ma_khu_vuc: "",
  ten_dia_diem: "",
  tinh_thanh: "",
  mo_ta: "",
  hinh_anh: "",
};

export default function AdminMasterDataPage() {
  const [activeTab, setActiveTab] = useState("categories");
  const [items, setItems] = useState([]);
  const [regions, setRegions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const currentTab = useMemo(() => TABS.find((tab) => tab.key === activeTab), [activeTab]);

  async function loadData(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const params = {
        page: nextPage,
        limit: pagination.limit,
        keyword: keyword || undefined,
      };

      const request =
        activeTab === "categories"
          ? adminMasterDataApi.getCategories(params)
          : activeTab === "regions"
            ? adminMasterDataApi.getRegions(params)
            : adminMasterDataApi.getDestinations(params);

      const [dataResponse, regionsResponse] = await Promise.all([
        request,
        activeTab === "destinations" || regions.length === 0
          ? adminMasterDataApi.getRegions({ page: 1, limit: 100 })
          : Promise.resolve(null),
      ]);

      setItems(getItems(dataResponse));
      setPagination(getPagination(dataResponse));
      if (regionsResponse) setRegions(getItems(regionsResponse));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải dữ liệu nền."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(page);
  }, [activeTab, page, keyword]);

  function resetForm() {
    setForm(INITIAL_FORM);
    setEditingItem(null);
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      if (activeTab === "categories") {
        if (!form.ten_danh_muc.trim()) {
          setError("Vui lòng nhập tên danh mục.");
          setSubmitting(false);
          return;
        }
        const payload = {
          ten_danh_muc: form.ten_danh_muc,
          mo_ta: form.mo_ta,
        };
        if (editingItem?.ma_danh_muc) await adminMasterDataApi.updateCategory(editingItem.ma_danh_muc, payload);
        else await adminMasterDataApi.createCategory(payload);
      } else if (activeTab === "regions") {
        if (!form.ten_khu_vuc.trim()) {
          setError("Vui lòng nhập tên khu vực.");
          setSubmitting(false);
          return;
        }
        const payload = {
          ten_khu_vuc: form.ten_khu_vuc,
          mo_ta: form.mo_ta,
        };
        if (editingItem?.ma_khu_vuc) await adminMasterDataApi.updateRegion(editingItem.ma_khu_vuc, payload);
        else await adminMasterDataApi.createRegion(payload);
      } else {
        if (!form.ma_khu_vuc || !form.ten_dia_diem.trim()) {
          setError("Vui lòng chọn khu vực và nhập tên địa điểm.");
          setSubmitting(false);
          return;
        }
        const payload = {
          ma_khu_vuc: Number(form.ma_khu_vuc),
          ten_dia_diem: form.ten_dia_diem,
          tinh_thanh: form.tinh_thanh,
          mo_ta: form.mo_ta,
          hinh_anh: form.hinh_anh,
        };
        if (editingItem?.ma_dia_diem) await adminMasterDataApi.updateDestination(editingItem.ma_dia_diem, payload);
        else await adminMasterDataApi.createDestination(payload);
      }

      setMessage(editingItem ? "Đã cập nhật dữ liệu nền thành công." : "Đã thêm dữ liệu nền thành công.");
      resetForm();
      setPage(1);
      await loadData(1);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể lưu dữ liệu nền."));
    } finally {
      setSubmitting(false);
    }
  }

  function startEditItem(item) {
    setEditingItem(item);
    setError("");
    setMessage("");

    if (activeTab === "categories") {
      setForm({ ...INITIAL_FORM, ten_danh_muc: item.ten_danh_muc || "", mo_ta: item.mo_ta || "" });
    } else if (activeTab === "regions") {
      setForm({ ...INITIAL_FORM, ten_khu_vuc: item.ten_khu_vuc || "", mo_ta: item.mo_ta || "" });
    } else {
      setForm({
        ...INITIAL_FORM,
        ma_khu_vuc: item.ma_khu_vuc || "",
        ten_dia_diem: item.ten_dia_diem || "",
        tinh_thanh: item.tinh_thanh || "",
        mo_ta: item.mo_ta || "",
        hinh_anh: item.hinh_anh || "",
      });
    }
  }

  async function handleDeleteItem() {
    if (!deletingItem) return;

    try {
      setDeleteLoading(true);
      setError("");
      setMessage("");

      if (activeTab === "categories") await adminMasterDataApi.deleteCategory(deletingItem.ma_danh_muc);
      else if (activeTab === "regions") await adminMasterDataApi.deleteRegion(deletingItem.ma_khu_vuc);
      else await adminMasterDataApi.deleteDestination(deletingItem.ma_dia_diem);

      setMessage("Đã xóa dữ liệu nền thành công.");
      setDeletingItem(null);
      if (editingItem === deletingItem) resetForm();
      await loadData(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể xóa dữ liệu nền. Có thể dữ liệu đang được sử dụng."));
      setDeletingItem(null);
    } finally {
      setDeleteLoading(false);
    }
  }

  function renderFormFields() {
    if (activeTab === "categories") {
      return (
        <>
          <Input
            placeholder="Tên danh mục"
            value={form.ten_danh_muc}
            onChange={(e) => updateField("ten_danh_muc", e.target.value)}
            required
          />
          <Textarea
            placeholder="Mô tả danh mục"
            rows={3}
            value={form.mo_ta}
            onChange={(e) => updateField("mo_ta", e.target.value)}
          />
        </>
      );
    }

    if (activeTab === "regions") {
      return (
        <>
          <Input
            placeholder="Tên khu vực"
            value={form.ten_khu_vuc}
            onChange={(e) => updateField("ten_khu_vuc", e.target.value)}
            required
          />
          <Textarea
            placeholder="Mô tả khu vực"
            rows={3}
            value={form.mo_ta}
            onChange={(e) => updateField("mo_ta", e.target.value)}
          />
        </>
      );
    }

    return (
      <>
        <Select
          options={[
            { value: "", label: "Chọn khu vực" },
            ...regions.map((region) => ({ value: region.ma_khu_vuc, label: region.ten_khu_vuc })),
          ]}
          value={form.ma_khu_vuc}
          onChange={(e) => updateField("ma_khu_vuc", e.target.value)}
          required
        />
        <Input
          placeholder="Tên địa điểm"
          value={form.ten_dia_diem}
          onChange={(e) => updateField("ten_dia_diem", e.target.value)}
          required
        />
        <Input
          placeholder="Tỉnh/thành"
          value={form.tinh_thanh}
          onChange={(e) => updateField("tinh_thanh", e.target.value)}
        />
        <Input
          placeholder="Ảnh địa điểm"
          value={form.hinh_anh}
          onChange={(e) => updateField("hinh_anh", e.target.value)}
        />
        <Textarea
          placeholder="Mô tả địa điểm"
          rows={3}
          value={form.mo_ta}
          onChange={(e) => updateField("mo_ta", e.target.value)}
        />
      </>
    );
  }

  function renderTableRows() {
    if (activeTab === "categories") {
      return items.map((item) => (
        <tr key={item.ma_danh_muc} className="hover:bg-slate-50/50 transition-colors">
          <td className="px-4 py-3 font-bold text-primary-700">#{item.ma_danh_muc}</td>
          <td className="px-4 py-3 font-bold text-text-primary">{item.ten_danh_muc}</td>
          <td className="px-4 py-3 text-text-secondary">{item.mo_ta || "-"}</td>
          <td className="px-4 py-3 text-right">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => startEditItem(item)}><Edit size={15} /> Sửa</Button>
              <Button type="button" variant="danger" size="sm" onClick={() => setDeletingItem(item)}><Trash2 size={15} /> Xóa</Button>
            </div>
          </td>
        </tr>
      ));
    }

    if (activeTab === "regions") {
      return items.map((item) => (
        <tr key={item.ma_khu_vuc} className="hover:bg-slate-50/50 transition-colors">
          <td className="px-4 py-3 font-bold text-primary-700">#{item.ma_khu_vuc}</td>
          <td className="px-4 py-3 font-bold text-text-primary">{item.ten_khu_vuc}</td>
          <td className="px-4 py-3 text-text-secondary">{item.mo_ta || "-"}</td>
          <td className="px-4 py-3 text-right">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => startEditItem(item)}><Edit size={15} /> Sửa</Button>
              <Button type="button" variant="danger" size="sm" onClick={() => setDeletingItem(item)}><Trash2 size={15} /> Xóa</Button>
            </div>
          </td>
        </tr>
      ));
    }

    return items.map((item) => (
      <tr key={item.ma_dia_diem} className="hover:bg-slate-50/50 transition-colors">
        <td className="px-4 py-3 font-bold text-primary-700">#{item.ma_dia_diem}</td>
        <td className="px-4 py-3">
          <p className="font-bold text-text-primary">{item.ten_dia_diem}</p>
          <p className="text-[13px] text-text-secondary">{item.tinh_thanh || "-"}</p>
        </td>
        <td className="px-4 py-3 font-medium text-slate-700">{item.ten_khu_vuc}</td>
        <td className="px-4 py-3 text-text-secondary max-w-[360px] truncate" title={item.mo_ta}>{item.mo_ta || "-"}</td>
        <td className="px-4 py-3 text-right">
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => startEditItem(item)}><Edit size={15} /> Sửa</Button>
            <Button type="button" variant="danger" size="sm" onClick={() => setDeletingItem(item)}><Trash2 size={15} /> Xóa</Button>
          </div>
        </td>
      </tr>
    ));
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Dữ liệu nền</h1>
        </div>
      </div>

      {(error || message) && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
          error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
        }`}>
          {error || message}
        </div>
      )}

      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-4 items-start">
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-border shadow-sm p-4 space-y-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setPage(1);
                    setKeyword("");
                    setSearchInput("");
                    resetForm();
                  }}
                  className={[
                    "w-full flex items-center gap-3 rounded-lg px-4 py-3 text-left font-bold transition-colors",
                    active ? "bg-primary-50 text-primary-700" : "text-text-secondary hover:bg-slate-50",
                  ].join(" ")}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-border shadow-sm p-4 space-y-4">
            <h2 className="font-black text-text-primary flex items-center gap-2">
              {editingItem ? <Edit size={18} className="text-primary-600" /> : <Plus size={18} className="text-primary-600" />}
              {editingItem ? `Cập nhật ${currentTab?.label.toLowerCase()}` : `Thêm ${currentTab?.label.toLowerCase()}`}
            </h2>
            {renderFormFields()}
            {editingItem && (
              <Button type="button" variant="ghost" className="w-full" onClick={resetForm}>
                <X size={16} />
                Hủy cập nhật
              </Button>
            )}
            <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
              {submitting ? "Đang lưu..." : editingItem ? "Cập nhật dữ liệu" : "Lưu dữ liệu"}
            </Button>
          </form>
        </div>

        <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
            <h2 className="text-base font-bold text-text-primary">{currentTab?.label}</h2>
            <form onSubmit={handleSearch} className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm kiếm..."
                className="pl-10 h-9 bg-white"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </form>
          </div>

          {loading ? (
            <div className="py-10">
              <LoadingSpinner label="Đang tải dữ liệu nền..." />
            </div>
          ) : items.length === 0 ? (
            <div className="py-10">
              <EmptyState title="Chưa có dữ liệu" description="Không tìm thấy dữ liệu phù hợp bộ lọc hiện tại." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Mã</th>
                    <th className="px-4 py-3">{activeTab === "destinations" ? "Địa điểm" : "Tên"}</th>
                    <th className="px-4 py-3">{activeTab === "destinations" ? "Khu vực" : "Mô tả"}</th>
                    {activeTab === "destinations" && <th className="px-4 py-3">Mô tả</th>}
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {renderTableRows()}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-4 border-t border-border bg-slate-50">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deletingItem)}
        title={`Xóa ${currentTab?.label.toLowerCase()}`}
        description={`Bạn có chắc muốn xóa "${
          deletingItem?.ten_danh_muc || deletingItem?.ten_khu_vuc || deletingItem?.ten_dia_diem || "dữ liệu này"
        }"? Nếu dữ liệu đang được sử dụng, hệ thống sẽ không cho xóa.`}
        confirmText="Xóa"
        cancelText="Hủy"
        confirmVariant="danger"
        loading={deleteLoading}
        onCancel={() => {
          if (!deleteLoading) setDeletingItem(null);
        }}
        onConfirm={handleDeleteItem}
      />
    </div>
  );
}

