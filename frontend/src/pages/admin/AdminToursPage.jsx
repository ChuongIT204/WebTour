import { Edit, ImagePlus, Plus, Save, X, Search, Filter, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { adminMasterDataApi } from "../../api/adminMasterDataApi";
import { adminTourApi } from "../../api/adminTourApi";
import { uploadTourImage } from "../../api/uploadApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import SafeImage from "../../components/common/SafeImage";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Textarea from "../../components/common/Textarea";
import { getErrorMessage, getItems, getPayload } from "../../utils/apiResponse";
import { getImageUrl } from "../../utils/imageHelper";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACTIVE_TOUR_STATUS = "Đang hoạt động";
const PAUSED_TOUR_STATUS = "Tạm ngưng";
const STOPPED_TOUR_STATUS = "Ngừng bán";
const TOUR_STATUS = [ACTIVE_TOUR_STATUS, PAUSED_TOUR_STATUS, STOPPED_TOUR_STATUS];
const DEFAULT_TOUR_FILTERS = {
  ma_danh_muc: "",
  trang_thai: "",
  co_may_bay: "",
  la_tour_rieng: "",
};

function getNextTourStatus(tour) {
  return tour?.trang_thai === PAUSED_TOUR_STATUS || tour?.trang_thai === STOPPED_TOUR_STATUS
    ? ACTIVE_TOUR_STATUS
    : STOPPED_TOUR_STATUS;
}

function getTourStatusActionLabel(tour) {
  return getNextTourStatus(tour) === STOPPED_TOUR_STATUS ? "Ngừng bán" : "Mở bán lại";
}

function getTourStatusActionClass(tour) {
  return getNextTourStatus(tour) === STOPPED_TOUR_STATUS
    ? "text-amber-700 border-amber-200 hover:bg-amber-50"
    : "text-success border-success/30 hover:bg-success/5 hover:text-success";
}

function buildTourQuery(keyword = "", filters = DEFAULT_TOUR_FILTERS) {
  const query = { page: 1, limit: 50 };
  const trimmedKeyword = keyword.trim();

  if (trimmedKeyword) query.keyword = trimmedKeyword;
  if (filters.ma_danh_muc) query.ma_danh_muc = filters.ma_danh_muc;
  if (filters.trang_thai) query.trang_thai = filters.trang_thai;
  if (filters.co_may_bay) query.co_may_bay = filters.co_may_bay;
  if (filters.la_tour_rieng) query.la_tour_rieng = filters.la_tour_rieng;

  return query;
}

function countActiveFilters(filters = DEFAULT_TOUR_FILTERS) {
  return Object.values(filters).filter(Boolean).length;
}

const emptyForm = {
  ma_danh_muc: "",
  ten_tour: "",
  mo_ta: "",
  lich_trinh_chi_tiet: "",
  so_ngay: 1,
  so_dem: 0,
  co_may_bay: false,
  khach_san_mo_ta: "",
  phuong_tien_mo_ta: "",
  dich_vu_bao_gom: "",
  dich_vu_khong_bao_gom: "",
  quy_dinh_tour: "",
  hinh_dai_dien: "",
  dia_diems: [],
  trang_thai: ACTIVE_TOUR_STATUS,
};

function normalizeTourDestinations(items = []) {
  const normalized = items
    .map((item, index) => ({
      ma_dia_diem: Number(item.ma_dia_diem),
      thu_tu_tham_quan: Number(item.thu_tu_tham_quan) || index + 1,
      la_dia_diem_chinh: Boolean(item.la_dia_diem_chinh),
    }))
    .filter((item) => item.ma_dia_diem);

  if (normalized.length > 0 && !normalized.some((item) => item.la_dia_diem_chinh)) {
    normalized[0].la_dia_diem_chinh = true;
  }

  return normalized.map((item, index) => ({
    ...item,
    thu_tu_tham_quan: index + 1,
  }));
}

export default function AdminToursPage() {
  const filterPanelRef = useRef(null);
  const didSkipInitialFilterEffect = useRef(false);
  const [tours, setTours] = useState([]);
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingTour, setEditingTour] = useState(null);
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [imageError, setImageError] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingTour, setDeletingTour] = useState(null);
  const [stoppingTour, setStoppingTour] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_TOUR_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_TOUR_FILTERS);

  async function loadTours(keyword = searchQuery, filters = appliedFilters) {
    try {
      setTableLoading(true);
      setError("");
      const tourResponse = await adminTourApi.getTours(buildTourQuery(keyword, filters));
      setTours(getItems(tourResponse));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể lọc danh sách tour"));
    } finally {
      setTableLoading(false);
    }
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [tourResponse, categoryResponse, destinationResponse] = await Promise.all([
        adminTourApi.getTours(buildTourQuery(searchQuery, appliedFilters)),
        adminMasterDataApi.getCategories(),
        adminMasterDataApi.getDestinations({ page: 1, limit: 200 }),
      ]);
      setTours(getItems(tourResponse));
      setCategories(getItems(categoryResponse));
      setDestinations(getItems(destinationResponse));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải dữ liệu tour"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    return () => {
      if (previewImage?.startsWith("blob:")) URL.revokeObjectURL(previewImage);
    };
  }, []);

  useEffect(() => {
    if (!didSkipInitialFilterEffect.current) {
      didSkipInitialFilterEffect.current = true;
      return;
    }

    const timer = setTimeout(() => {
      loadTours(searchQuery, appliedFilters);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, appliedFilters]);

  useEffect(() => {
    if (!filterOpen) return undefined;

    function handleClickOutside(event) {
      if (filterPanelRef.current && !filterPanelRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [filterOpen]);

  function resetForm() {
    if (previewImage?.startsWith("blob:")) URL.revokeObjectURL(previewImage);
    setFormData(emptyForm);
    setEditingTour(null);
    setSelectedImageFile(null);
    setPreviewImage("");
    setImageError("");
    setMessage("");
    setError("");
  }

  function updateField(name, value) {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function updateDraftFilter(name, value) {
    setDraftFilters((prev) => ({ ...prev, [name]: value }));
  }

  function openFilterPanel() {
    setDraftFilters(appliedFilters);
    setFilterOpen((prev) => !prev);
  }

  function applyFilters() {
    setAppliedFilters({ ...draftFilters });
    setFilterOpen(false);
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_TOUR_FILTERS);
    setAppliedFilters(DEFAULT_TOUR_FILTERS);
    setFilterOpen(false);
  }

  function toggleDestination(destination) {
    const destinationId = Number(destination.ma_dia_diem);

    setFormData((prev) => {
      const exists = prev.dia_diems.some((item) => Number(item.ma_dia_diem) === destinationId);
      const nextDestinations = exists
        ? prev.dia_diems.filter((item) => Number(item.ma_dia_diem) !== destinationId)
        : [
            ...prev.dia_diems,
            {
              ma_dia_diem: destinationId,
              thu_tu_tham_quan: prev.dia_diems.length + 1,
              la_dia_diem_chinh: prev.dia_diems.length === 0,
            },
          ];

      return {
        ...prev,
        dia_diems: normalizeTourDestinations(nextDestinations),
      };
    });
  }

  function setPrimaryDestination(destinationId) {
    const primaryId = Number(destinationId);

    setFormData((prev) => ({
      ...prev,
      dia_diems: normalizeTourDestinations(
        prev.dia_diems.map((item) => ({
          ...item,
          la_dia_diem_chinh: Number(item.ma_dia_diem) === primaryId,
        }))
      ),
    }));
  }

  function handleSelectImage(event) {
    const file = event.target.files?.[0];
    setImageError("");

    if (!file) {
      setSelectedImageFile(null);
      setPreviewImage(formData.hinh_dai_dien ? getImageUrl(formData.hinh_dai_dien, "tours") : "");
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError("Chỉ cho phép ảnh jpg, jpeg, png hoặc webp.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError("Ảnh không được vượt quá 5MB.");
      event.target.value = "";
      return;
    }

    if (previewImage?.startsWith("blob:")) URL.revokeObjectURL(previewImage);
    setSelectedImageFile(file);
    setPreviewImage(URL.createObjectURL(file));
  }

  async function startEdit(tour) {
    if (previewImage?.startsWith("blob:")) URL.revokeObjectURL(previewImage);
    let tourDetail = tour;

    try {
      if (tour.ma_tour) {
        const detailResponse = await adminTourApi.getTourDetail(tour.ma_tour);
        tourDetail = getPayload(detailResponse) || tour;
      }
    } catch (err) {
      setError(getErrorMessage(err, "Khong the tai chi tiet dia diem cua tour."));
    }

    setEditingTour(tourDetail);
    setSelectedImageFile(null);
    setImageError("");
    setMessage("");
    if (tourDetail !== tour) setError("");
    setFormData({
      ma_danh_muc: tourDetail.ma_danh_muc || "",
      ten_tour: tourDetail.ten_tour || "",
      mo_ta: tourDetail.mo_ta || "",
      lich_trinh_chi_tiet: tourDetail.lich_trinh_chi_tiet || "",
      so_ngay: tourDetail.so_ngay || 1,
      so_dem: tourDetail.so_dem || 0,
      co_may_bay: Boolean(tourDetail.co_may_bay),
      khach_san_mo_ta: tourDetail.khach_san_mo_ta || "",
      phuong_tien_mo_ta: tourDetail.phuong_tien_mo_ta || "",
      dich_vu_bao_gom: tourDetail.dich_vu_bao_gom || "",
      dich_vu_khong_bao_gom: tourDetail.dich_vu_khong_bao_gom || "",
      quy_dinh_tour: tourDetail.quy_dinh_tour || "",
      hinh_dai_dien: tourDetail.hinh_dai_dien || "",
      dia_diems: normalizeTourDestinations(tourDetail.dia_diems || []),
      trang_thai: tour.trang_thai || "Đang hoạt động",
    });
    setPreviewImage(tourDetail.hinh_dai_dien ? getImageUrl(tourDetail.hinh_dai_dien, "tours") : "");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function resolveImageBeforeSubmit() {
    let imageUrl = formData.hinh_dai_dien || "";

    if (selectedImageFile) {
      setUploadingImage(true);
      const uploadResponse = await uploadTourImage(selectedImageFile);
      const uploadPayload = getPayload(uploadResponse);
      imageUrl = uploadPayload?.imageUrl;
      setUploadingImage(false);

      if (!imageUrl) {
        throw new Error("Upload ảnh thất bại");
      }
    }

    return imageUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setImageError("");

    if (!formData.ma_danh_muc || !formData.ten_tour || !formData.so_ngay) {
      setError("Vui lòng nhập danh mục, tên tour và số ngày.");
      return;
    }

    if (formData.dia_diems.length === 0) {
      setError("Vui lòng chọn ít nhất một địa điểm cho tour.");
      return;
    }

    if (!editingTour && !selectedImageFile) {
      setImageError("Vui lòng chọn ảnh đại diện trước khi tạo tour mới.");
      return;
    }

    try {
      setSaving(true);
      const imageUrl = await resolveImageBeforeSubmit();
      const payload = {
        ...formData,
        ma_danh_muc: Number(formData.ma_danh_muc),
        so_ngay: Number(formData.so_ngay),
        so_dem: Number(formData.so_dem) || 0,
        co_may_bay: Boolean(formData.co_may_bay),
        hinh_dai_dien: imageUrl,
        dia_diems: normalizeTourDestinations(formData.dia_diems),
      };

      if (editingTour?.ma_tour) {
        await adminTourApi.updateTour(editingTour.ma_tour, payload);
        setMessage("Cập nhật tour thành công.");
      } else {
        await adminTourApi.createTour(payload);
        setMessage("Tạo tour thành công.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setUploadingImage(false);
      setError(getErrorMessage(err, err.message || "Lưu tour thất bại."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTour() {
    if (!deletingTour?.ma_tour) return;

    try {
      setDeleteLoading(true);
      setError("");
      setMessage("");

      await adminTourApi.deleteTour(deletingTour.ma_tour);

      if (editingTour?.ma_tour === deletingTour.ma_tour) {
        resetForm();
      }

      const deletedName = deletingTour.ten_tour;
      setDeletingTour(null);
      await loadData();
      setMessage(`Đã xóa tour “${deletedName}”.`);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể xóa tour."));
      setDeletingTour(null);
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleStopTour() {
    if (!stoppingTour?.ma_tour) return;
    const nextStatus = stoppingTour.nextStatus || getNextTourStatus(stoppingTour);

    try {
      setDeleteLoading(true);
      setError("");
      setMessage("");
      await adminTourApi.updateTourStatus(stoppingTour.ma_tour, { trang_thai: nextStatus });
      const tourName = stoppingTour.ten_tour;
      setStoppingTour(null);
      await loadData();
      setMessage(`Đã cập nhật tour “${tourName}” sang trạng thái ${nextStatus}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái tour."));
      setStoppingTour(null);
    } finally {
      setDeleteLoading(false);
    }
  }

  if (loading) return <LoadingSpinner label="Đang tải danh sách tour..." />;

  const selectedDestinationIds = new Set(formData.dia_diems.map((item) => Number(item.ma_dia_diem)));
  const primaryDestinationId = formData.dia_diems.find((item) => item.la_dia_diem_chinh)?.ma_dia_diem;
  const isReopenTourAction = stoppingTour?.nextStatus === ACTIVE_TOUR_STATUS;
  const activeFilterCount = countActiveFilters(appliedFilters);

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Quản lý Tour</h1>
        </div>
        <Button onClick={resetForm} variant="primary" className="shadow-lg shadow-primary-600/20">
          <Plus size={18} className="mr-2" />
          Thêm tour mới
        </Button>
      </div>

      {(error || message || imageError) && (
        <div className={`rounded-lg border px-4 py-3 text-sm font-medium flex items-center gap-3 shadow-sm ${
          error || imageError ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
        }`}>
          {error || imageError || message}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px] items-start">
        {/* Bảng danh sách tour */}
        <div className="bg-white rounded-lg border border-border shadow-sm overflow-visible flex flex-col order-2 xl:order-1">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
            <h2 className="text-base font-bold text-text-primary">Danh sách Tour ({tours.length})</h2>
            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <Input 
                  placeholder="Tìm kiếm tour..." 
                  className="pl-10 h-9 bg-white" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="relative" ref={filterPanelRef}>
                <Button
                  variant="outline"
                  className={`h-9 px-3 bg-white relative ${activeFilterCount ? "border-primary-600 bg-primary-50 text-primary-700" : ""}`}
                  onClick={openFilterPanel}
                  title="Lọc tour"
                >
                  <Filter size={18} />
                  {activeFilterCount > 0 && (
                    <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-primary-600 px-1.5 py-0.5 text-[11px] font-black leading-none text-white shadow-sm">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>

                {filterOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-[1000] w-[360px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-160px)] overflow-y-auto rounded-xl border border-border bg-white p-3 text-left shadow-xl">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-black text-text-primary">Lọc tour</h3>
                      {activeFilterCount > 0 && (
                        <span className="rounded-full bg-primary-50 px-2 py-1 text-[12px] font-bold text-primary-700">
                          {activeFilterCount} bộ lọc
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <label className="block">
                        <span className="mb-1 block text-[13px] font-bold text-slate-600">Danh mục tour</span>
                        <Select
                          value={draftFilters.ma_danh_muc}
                          onChange={(event) => updateDraftFilter("ma_danh_muc", event.target.value)}
                          options={[
                            { value: "", label: "Tất cả" },
                            ...categories.map((category) => ({
                              value: String(category.ma_danh_muc),
                              label: category.ten_danh_muc,
                            })),
                          ]}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[13px] font-bold text-slate-600">Trạng thái tour</span>
                        <Select
                          value={draftFilters.trang_thai}
                          onChange={(event) => updateDraftFilter("trang_thai", event.target.value)}
                          options={[
                            { value: "", label: "Tất cả" },
                            ...TOUR_STATUS.map((status) => ({ value: status, label: status })),
                          ]}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[13px] font-bold text-slate-600">Có máy bay</span>
                        <Select
                          value={draftFilters.co_may_bay}
                          onChange={(event) => updateDraftFilter("co_may_bay", event.target.value)}
                          options={[
                            { value: "", label: "Tất cả" },
                            { value: "true", label: "Có máy bay" },
                            { value: "false", label: "Không có máy bay" },
                          ]}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[13px] font-bold text-slate-600">Loại tour</span>
                        <Select
                          value={draftFilters.la_tour_rieng}
                          onChange={(event) => updateDraftFilter("la_tour_rieng", event.target.value)}
                          options={[
                            { value: "", label: "Tất cả" },
                            { value: "false", label: "Tour thường" },
                            { value: "true", label: "Tour riêng" },
                          ]}
                        />
                      </label>
                    </div>

                    <div className="sticky bottom-0 -mx-3 mt-3 flex items-center justify-end gap-2 border-t border-border bg-white px-3 pt-3 pb-1">
                      <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                        Xóa lọc
                      </Button>
                      <Button type="button" variant="primary" size="sm" onClick={applyFilters}>
                        Áp dụng
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {tableLoading ? (
            <div className="py-10">
              <LoadingSpinner label="Đang lọc danh sách tour..." />
            </div>
          ) : tours.length === 0 ? (
            <div className="py-10">
              <EmptyState title="Không tìm thấy tour" description="Chưa có tour nào hoặc không khớp với tìm kiếm/bộ lọc." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tour & Hành trình</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {tours.map((tour) => (
                    <tr key={tour.ma_tour} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-4">
                          <SafeImage
                            src={getImageUrl(tour.hinh_dai_dien, "tours")}
                            alt={tour.ten_tour || "Tour du lịch"}
                            fallbackText="No Image"
                            className="h-16 w-24 rounded-xl object-cover shadow-sm border border-slate-200 shrink-0"
                          />
                          <div>
                            <p className="font-bold text-text-primary line-clamp-2 leading-tight mb-1">{tour.ten_tour}</p>
                            <p className="text-[13px] text-text-secondary font-medium bg-slate-100 inline-block px-2.5 py-0.5 rounded-md">
                              {tour.so_ngay} ngày / {tour.so_dem} đêm
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-text-secondary font-medium">
                        {tour.ten_danh_muc || tour.ma_danh_muc}
                      </td>
                      <td className="px-4 py-3">
                        <BadgeStatus status={tour.trang_thai} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => startEdit(tour)} className="hover:bg-primary-50 hover:text-primary-700 hover:border-primary-200">
                            <Edit size={16} /> Sửa
                          </Button>
                          {Number(tour.so_lich_tour || 0) > 0 || Number(tour.tong_booking || 0) > 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className={getTourStatusActionClass(tour)}
                              onClick={() => setStoppingTour({ ...tour, nextStatus: getNextTourStatus(tour) })}
                              title={getTourStatusActionLabel(tour)}
                            >
                              {getTourStatusActionLabel(tour)}
                            </Button>
                          ) : (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeletingTour(tour)}
                              title="Xóa tour"
                            >
                              <Trash2 size={16} /> Xóa
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Form nhập liệu */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-border shadow-md overflow-hidden sticky top-20 order-1 xl:order-2">
          <div className="p-4 border-b border-border bg-slate-900 text-white flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              {editingTour ? <><Edit size={20} className="text-primary-400" /> Cập nhật Tour</> : <><Plus size={20} className="text-primary-400" /> Thêm Tour Mới</>}
            </h2>
            {editingTour && (
              <button type="button" className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-300 hover:text-white" onClick={resetForm}>
                <X size={20} />
              </button>
            )}
          </div>

          <div className="p-4 space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-primary-700">Ảnh đại diện</h3>
              <label className="block text-[14px] font-semibold text-slate-700 mb-2">
                Ảnh đại diện banner <span className="text-error">*</span>
              </label>
              <div className="relative group overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-primary-400 transition-all cursor-pointer">
                <SafeImage
                  src={previewImage || getImageUrl(formData.hinh_dai_dien, "tours")}
                  alt="Preview tour"
                  fallbackText="Chưa có ảnh đại diện"
                  className="h-48 w-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="bg-white text-slate-900 px-4 py-2 rounded-xl font-bold text-sm shadow-lg flex items-center gap-2">
                    <ImagePlus size={18} />
                    {previewImage || formData.hinh_dai_dien ? "Thay đổi ảnh" : "Chọn ảnh"}
                  </div>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={handleSelectImage}
                />
              </div>
              <p className="text-xs text-text-secondary mt-2 text-center">
                {selectedImageFile
                  ? `Đã chọn: ${selectedImageFile.name}`
                  : editingTour && formData.hinh_dai_dien
                    ? "Đang dùng ảnh đã lưu. Chọn file mới nếu muốn thay đổi."
                    : "Định dạng JPG, PNG, WEBP. Tối đa 5MB."}
              </p>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-primary-700">Thông tin cơ bản</h3>
              <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Danh mục tour <span className="text-error">*</span></label>
              <Select
                value={formData.ma_danh_muc}
                onChange={(event) => updateField("ma_danh_muc", event.target.value)}
                options={[
                  { value: "", label: "-- Chọn danh mục --" },
                  ...categories.map(c => ({ value: c.ma_danh_muc, label: c.ten_danh_muc }))
                ]}
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-primary-700">Địa điểm tham quan</h3>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="block text-[14px] font-semibold text-slate-700">
                  Địa điểm tham quan <span className="text-error">*</span>
                </label>
                <span className="text-xs font-semibold text-text-secondary">
                  Đã chọn {formData.dia_diems.length}
                </span>
              </div>

              {destinations.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-text-secondary">
                  Chưa có địa điểm. Vui lòng thêm địa điểm ở mục Dữ liệu nền.
                </div>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border bg-slate-50 p-2">
                  {destinations.map((destination) => {
                    const destinationId = Number(destination.ma_dia_diem);
                    const selected = selectedDestinationIds.has(destinationId);

                    return (
                      <div
                        key={destination.ma_dia_diem}
                        className="flex items-center gap-3 rounded-md bg-white px-3 py-2 text-sm shadow-sm"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-600"
                          checked={selected}
                          onChange={() => toggleDestination(destination)}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-text-primary">{destination.ten_dia_diem}</p>
                          <p className="truncate text-xs text-text-secondary">
                            {destination.ten_khu_vuc || "-"}{destination.tinh_thanh ? ` · ${destination.tinh_thanh}` : ""}
                          </p>
                        </div>
                        <label className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold ${selected ? "text-primary-700" : "text-slate-400"}`}>
                          <input
                            type="radio"
                            name="primary_destination"
                            className="h-3.5 w-3.5 border-slate-300 text-primary-600 focus:ring-primary-600"
                            disabled={!selected}
                            checked={Number(primaryDestinationId) === destinationId}
                            onChange={() => setPrimaryDestination(destinationId)}
                          />
                          Chính
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Tên tour <span className="text-error">*</span></label>
              <Input
                value={formData.ten_tour}
                onChange={(event) => updateField("ten_tour", event.target.value)}
                placeholder="VD: Khám phá Phú Quốc 3N2Đ..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Số ngày</label>
                <Input
                  type="number"
                  min="1"
                  value={formData.so_ngay}
                  onChange={(event) => updateField("so_ngay", event.target.value)}
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Số đêm</label>
                <Input
                  type="number"
                  min="0"
                  value={formData.so_dem}
                  onChange={(event) => updateField("so_dem", event.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Trạng thái bán</label>
              <Select
                value={formData.trang_thai}
                onChange={(event) => updateField("trang_thai", event.target.value)}
                options={TOUR_STATUS.map(s => ({ value: s, label: s }))}
              />
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-border p-4 cursor-pointer hover:bg-slate-50 transition-colors">
              <input
                type="checkbox"
                className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-600"
                checked={formData.co_may_bay}
                onChange={(event) => updateField("co_may_bay", event.target.checked)}
              />
              <span className="text-[14px] font-bold text-text-primary">Bao gồm vé máy bay khứ hồi</span>
            </label>

            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-primary-700">Mô tả và lịch trình</h3>
              <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Mô tả chi tiết</label>
              <Textarea
                value={formData.mo_ta}
                onChange={(event) => updateField("mo_ta", event.target.value)}
                rows={5}
                placeholder="Nhập mô tả hành trình, điểm nổi bật..."
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Lịch trình chi tiết</label>
              <Textarea
                value={formData.lich_trinh_chi_tiet}
                onChange={(event) => updateField("lich_trinh_chi_tiet", event.target.value)}
                rows={7}
                placeholder="VD: Ngày 1: TP.HCM - Đà Lạt. Ngày 2: Tham quan Langbiang, hồ Xuân Hương. Ngày 3: Tự do mua sắm và kết thúc tour."
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-primary-700">Dịch vụ và quy định</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Khách sạn mô tả</label>
                  <Textarea
                    value={formData.khach_san_mo_ta}
                    onChange={(event) => updateField("khach_san_mo_ta", event.target.value)}
                    rows={3}
                    placeholder="VD: Khách sạn tiêu chuẩn 3 sao, phòng 2 khách..."
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Phương tiện mô tả</label>
                  <Textarea
                    value={formData.phuong_tien_mo_ta}
                    onChange={(event) => updateField("phuong_tien_mo_ta", event.target.value)}
                    rows={3}
                    placeholder="VD: Xe du lịch đời mới, máy bay nếu có..."
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Dịch vụ bao gồm</label>
                  <Textarea
                    value={formData.dich_vu_bao_gom}
                    onChange={(event) => updateField("dich_vu_bao_gom", event.target.value)}
                    rows={3}
                    placeholder="VD: Xe đưa đón, khách sạn, vé tham quan, hướng dẫn viên..."
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Dịch vụ không bao gồm</label>
                  <Textarea
                    value={formData.dich_vu_khong_bao_gom}
                    onChange={(event) => updateField("dich_vu_khong_bao_gom", event.target.value)}
                    rows={3}
                    placeholder="VD: Chi phí cá nhân, VAT, phụ phí ngoài chương trình..."
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Quy định tour</label>
                  <Textarea
                    value={formData.quy_dinh_tour}
                    onChange={(event) => updateField("quy_dinh_tour", event.target.value)}
                    rows={3}
                    placeholder="VD: Khách vui lòng có mặt đúng giờ, quy định hủy đổi..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-border bg-slate-50">
            <Button type="submit" variant="primary" size="lg" className="w-full text-[16px] shadow-lg shadow-primary-600/20" disabled={saving || uploadingImage}>
              <Save size={20} className="mr-2" />
              {uploadingImage ? "Đang xử lý ảnh..." : saving ? "Đang lưu..." : editingTour ? "Lưu thay đổi" : "Tạo tour mới"}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(deletingTour)}
        title="Xóa tour"
        description={`Bạn có chắc muốn xóa “${deletingTour?.ten_tour || "tour này"}”? Tour đã phát sinh booking sẽ không thể xóa và nên chuyển sang trạng thái Ngừng bán.`}
        confirmText="Xóa tour"
        cancelText="Không xóa"
        confirmVariant="danger"
        loading={deleteLoading}
        onCancel={() => {
          if (!deleteLoading) setDeletingTour(null);
        }}
        onConfirm={handleDeleteTour}
      />
      <ConfirmModal
        open={Boolean(stoppingTour)}
        title={isReopenTourAction ? "Mở bán lại tour" : "Ngừng bán tour"}
        description={isReopenTourAction ? "Bạn có chắc muốn mở bán lại tour này?" : "Bạn có chắc muốn ngừng bán tour này?"}
        confirmText={isReopenTourAction ? "Mở bán lại" : "Ngừng bán"}
        cancelText="Hủy"
        confirmVariant={isReopenTourAction ? "primary" : "danger"}
        loading={deleteLoading}
        onCancel={() => {
          if (!deleteLoading) setStoppingTour(null);
        }}
        onConfirm={handleStopTour}
      />
    </div>
  );
}
