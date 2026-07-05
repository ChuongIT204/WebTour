import { Calendar as CalendarIcon, Eye, Mail, Map, Pencil, Phone, Plus, Search, UserRound, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminBookingApi } from "../../api/adminBookingApi";
import { adminScheduleApi } from "../../api/adminScheduleApi";
import { adminTourApi } from "../../api/adminTourApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import Select from "../../components/common/Select";
import { getErrorMessage, getItems, getPagination, getPayload } from "../../utils/apiResponse";
import { SCHEDULE_STATUS } from "../../utils/constants";
import { formatCurrency, formatDate } from "../../utils/formatters";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.values(SCHEDULE_STATUS).map((status) => ({ value: status, label: status })),
];

const emptyScheduleForm = {
  ma_tour: "",
  ngay_khoi_hanh: "",
  ngay_ket_thuc: "",
  so_cho_toi_da: 30,
  gia_nguoi_lon: "",
  gia_tre_em: "",
  phu_thu_phong_don: 0,
  trang_thai: SCHEDULE_STATUS.AVAILABLE,
};

function toDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

export default function AdminSchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [tours, setTours] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [formData, setFormData] = useState(emptyScheduleForm);
  const [selectedScheduleDetail, setSelectedScheduleDetail] = useState(null);
  const [selectedBookingDetail, setSelectedBookingDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [bookingDetailLoading, setBookingDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadSchedules(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await adminScheduleApi.getSchedules({
        page: nextPage,
        limit: pagination.limit,
        keyword: keyword || undefined,
        trang_thai: status || undefined,
      });

      setSchedules(getItems(response));
      setPagination(getPagination(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải lịch tour."));
    } finally {
      setLoading(false);
    }
  }

  async function loadTours() {
    try {
      const response = await adminTourApi.getTours({ page: 1, limit: 100 });
      setTours(getItems(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách tour."));
    }
  }

  useEffect(() => {
    loadSchedules(page);
  }, [page, keyword, status]);

  useEffect(() => {
    loadTours();
  }, []);

  const summary = useMemo(() => {
    return schedules.reduce(
      (acc, schedule) => {
        acc.totalSeats += Number(schedule.so_cho_toi_da || 0);
        acc.bookedSeats += Number(schedule.so_cho_da_dat || 0);
        if (schedule.trang_thai === SCHEDULE_STATUS.AVAILABLE) acc.available += 1;
        return acc;
      },
      { totalSeats: 0, bookedSeats: 0, available: 0 }
    );
  }, [schedules]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  function updateFormField(name, value) {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function startCreateSchedule() {
    setEditingSchedule(null);
    setFormData(emptyScheduleForm);
    setFormOpen(true);
    setMessage("");
    setError("");
  }

  function startEditSchedule(schedule) {
    setEditingSchedule(schedule);
    setFormData({
      ma_tour: schedule.ma_tour || "",
      ngay_khoi_hanh: toDateInput(schedule.ngay_khoi_hanh),
      ngay_ket_thuc: toDateInput(schedule.ngay_ket_thuc),
      so_cho_toi_da: schedule.so_cho_toi_da || 30,
      gia_nguoi_lon: schedule.gia_nguoi_lon || "",
      gia_tre_em: schedule.gia_tre_em || "",
      phu_thu_phong_don: schedule.phu_thu_phong_don || 0,
      trang_thai: schedule.trang_thai || SCHEDULE_STATUS.AVAILABLE,
    });
    setFormOpen(true);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeScheduleForm() {
    setEditingSchedule(null);
    setFormData(emptyScheduleForm);
    setFormOpen(false);
  }

  async function handleSubmitSchedule(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!formData.ma_tour || !formData.ngay_khoi_hanh || !formData.ngay_ket_thuc) {
      setError("Vui lòng chọn tour, ngày khởi hành và ngày kết thúc.");
      return;
    }

    if (Number(formData.so_cho_toi_da) <= 0) {
      setError("Số chỗ tối đa phải lớn hơn 0.");
      return;
    }

    if (new Date(formData.ngay_ket_thuc) < new Date(formData.ngay_khoi_hanh)) {
      setError("Ngày kết thúc phải lớn hơn hoặc bằng ngày khởi hành.");
      return;
    }

    if (editingSchedule?.ma_lich && Number(formData.so_cho_toi_da) < Number(editingSchedule.so_cho_da_dat || 0)) {
      setError("Số chỗ tối đa không được nhỏ hơn số chỗ đã đặt.");
      return;
    }

    if (
      Number(formData.gia_nguoi_lon) < 0 ||
      Number(formData.gia_tre_em) < 0 ||
      Number(formData.phu_thu_phong_don) < 0
    ) {
      setError("Giá người lớn, giá trẻ em và phụ thu phòng đơn không được âm.");
      return;
    }

    const payload = {
      ma_tour: Number(formData.ma_tour),
      ngay_khoi_hanh: formData.ngay_khoi_hanh,
      ngay_ket_thuc: formData.ngay_ket_thuc,
      so_cho_toi_da: Number(formData.so_cho_toi_da),
      gia_nguoi_lon: Number(formData.gia_nguoi_lon) || 0,
      gia_tre_em: Number(formData.gia_tre_em) || 0,
      phu_thu_phong_don: Number(formData.phu_thu_phong_don) || 0,
      trang_thai: formData.trang_thai,
    };

    try {
      setSaving(true);
      if (editingSchedule?.ma_lich) {
        await adminScheduleApi.updateSchedule(editingSchedule.ma_lich, payload);
        setMessage(`Đã cập nhật lịch #${editingSchedule.ma_lich}.`);
      } else {
        await adminScheduleApi.createSchedule(payload);
        setMessage("Đã tạo lịch khởi hành mới.");
      }
      closeScheduleForm();
      await loadSchedules(1);
      setPage(1);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể lưu lịch khởi hành."));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(schedule, nextStatus) {
    if (!nextStatus || nextStatus === schedule.trang_thai) return;

    try {
      setActionLoading(String(schedule.ma_lich));
      setError("");
      setMessage("");
      await adminScheduleApi.updateScheduleStatus(schedule.ma_lich, { trang_thai: nextStatus });
      setMessage(`Đã cập nhật lịch #${schedule.ma_lich}.`);
      await loadSchedules(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái lịch tour."));
    } finally {
      setActionLoading("");
    }
  }

  async function handleViewBookings(schedule) {
    try {
      setDetailLoading(true);
      setDetailError("");
      const response = await adminBookingApi.getBookingsBySchedule(schedule.ma_lich);
      setSelectedScheduleDetail(getPayload(response));
    } catch (err) {
      setDetailError(getErrorMessage(err, "Không thể tải danh sách người đặt của lịch tour."));
      setSelectedScheduleDetail({
        summary: schedule,
        bookings: [],
      });
    } finally {
      setDetailLoading(false);
    }
  }

  function closeScheduleDetail() {
    setSelectedScheduleDetail(null);
    setDetailError("");
  }

  async function openBookingDetail(booking) {
    try {
      setBookingDetailLoading(true);
      setDetailError("");
      const response = await adminBookingApi.getBookingDetail(booking.ma_dat_tour);
      setSelectedBookingDetail(getPayload(response));
    } catch (err) {
      setDetailError(getErrorMessage(err, "Không thể tải chi tiết booking."));
    } finally {
      setBookingDetailLoading(false);
    }
  }

  const detailSummary = selectedScheduleDetail?.summary;
  const detailBookings = selectedScheduleDetail?.bookings || [];
  const tourOptions = [
    { value: "", label: "-- Chọn tour --" },
    ...tours.map((tour) => ({ value: tour.ma_tour, label: tour.ten_tour })),
  ];

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Lịch trình Tour</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" className="shadow-sm" onClick={startCreateSchedule}>
            <Plus size={18} />
            Thêm lịch
          </Button>
          <Button variant="primary" className="shadow-lg shadow-primary-600/20" onClick={() => loadSchedules(page)}>
            Tải lại
          </Button>
        </div>
      </div>

      {(error || message) && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
          error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
        }`}>
          {error || message}
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSubmitSchedule} className="rounded-lg border border-border bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-text-primary">
                {editingSchedule ? `Sửa lịch #${editingSchedule.ma_lich}` : "Tạo lịch khởi hành"}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Giá người lớn, giá trẻ em và số chỗ được lưu trực tiếp vào bảng LICHTOUR.
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={closeScheduleForm}>
              <X size={16} />
              Đóng
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Tour <span className="text-error">*</span></label>
              <Select
                value={formData.ma_tour}
                options={tourOptions}
                onChange={(event) => updateFormField("ma_tour", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Ngày khởi hành <span className="text-error">*</span></label>
              <Input
                type="date"
                value={formData.ngay_khoi_hanh}
                onChange={(event) => updateFormField("ngay_khoi_hanh", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Ngày kết thúc <span className="text-error">*</span></label>
              <Input
                type="date"
                value={formData.ngay_ket_thuc}
                onChange={(event) => updateFormField("ngay_ket_thuc", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Số chỗ tối đa <span className="text-error">*</span></label>
              <Input
                type="number"
                min="1"
                value={formData.so_cho_toi_da}
                onChange={(event) => updateFormField("so_cho_toi_da", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Giá người lớn <span className="text-error">*</span></label>
              <Input
                type="number"
                min="0"
                value={formData.gia_nguoi_lon}
                onChange={(event) => updateFormField("gia_nguoi_lon", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Giá trẻ em <span className="text-error">*</span></label>
              <Input
                type="number"
                min="0"
                value={formData.gia_tre_em}
                onChange={(event) => updateFormField("gia_tre_em", event.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Phụ thu phòng đơn</label>
              <Input
                type="number"
                min="0"
                value={formData.phu_thu_phong_don}
                onChange={(event) => updateFormField("phu_thu_phong_don", event.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Trạng thái <span className="text-error">*</span></label>
              <Select
                value={formData.trang_thai}
                options={Object.values(SCHEDULE_STATUS).map((item) => ({ value: item, label: item }))}
                onChange={(event) => updateFormField("trang_thai", event.target.value)}
                required
              />
            </div>
          </div>

          {editingSchedule?.ma_lich && Number(editingSchedule.so_cho_da_dat || 0) > 0 && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
              Giá mới chỉ áp dụng cho booking tạo sau thời điểm cập nhật. Booking cũ vẫn giữ giá đã áp dụng.
            </div>
          )}

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeScheduleForm}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Đang lưu..." : editingSchedule ? "Cập nhật lịch" : "Tạo lịch"}
            </Button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Tổng lịch</p>
          <p className="text-xl font-black text-text-primary mt-1">{pagination.total}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Đang mở bán</p>
          <p className="text-xl font-black text-success mt-1">{summary.available}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Chỗ đã đặt trang này</p>
          <p className="text-xl font-black text-primary-600 mt-1">{summary.bookedSeats}/{summary.totalSeats}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-base font-bold text-text-primary">Danh sách lịch khởi hành</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form onSubmit={handleSearch} className="relative w-full sm:w-64 xl:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm tên tour..."
                className="pl-10 h-9 bg-white"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </form>
            <Select
              className="h-9 min-w-0 py-2 sm:w-48"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            />
            <Button variant="primary" className="h-9 px-4" onClick={handleSearch}>
              Tìm kiếm
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="py-10">
            <LoadingSpinner label="Đang tải lịch tour..." />
          </div>
        ) : schedules.length === 0 ? (
          <div className="py-10">
            <EmptyState title="Chưa có lịch tour" description="Không tìm thấy lịch tour phù hợp bộ lọc hiện tại." />
          </div>
        ) : (
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[70px] px-3 py-3">Mã</th>
                  <th className="w-[30%] px-3 py-3">Tour</th>
                  <th className="w-[16%] px-3 py-3">Khởi hành</th>
                  <th className="w-[14%] px-3 py-3">Giá</th>
                  <th className="w-[13%] px-3 py-3 text-center">Chỗ</th>
                  <th className="w-[210px] px-3 py-3 text-right">Trạng thái / thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {schedules.map((schedule) => (
                  <tr key={schedule.ma_lich} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-3 py-3">
                      <span className="font-bold text-slate-700">#{schedule.ma_lich}</span>
                    </td>
                    <td className="px-3 py-3">
                      <p className="flex min-w-0 items-start gap-2 font-bold leading-5 text-text-primary" title={schedule.ten_tour}>
                        <Map size={16} className="text-primary-500 shrink-0" />
                        <span className="line-clamp-2 break-words">{schedule.ten_tour}</span>
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-start gap-2 text-text-primary text-[14px] font-medium">
                        <CalendarIcon size={14} className="shrink-0 text-slate-400" />
                        <span className="leading-5">{formatDate(schedule.ngay_khoi_hanh)} - {formatDate(schedule.ngay_ket_thuc)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-text-primary">{formatCurrency(schedule.gia_nguoi_lon)}</p>
                      <p className="mt-1 text-[12px] font-medium text-text-secondary">
                        Phòng đơn: {formatCurrency(schedule.phu_thu_phong_don)}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="inline-flex flex-col items-center gap-0.5 rounded-lg bg-slate-100 px-2 py-1 text-[12px] font-bold leading-4 text-slate-700">
                        <span className="inline-flex items-center gap-1">
                        <Users size={14} />
                          Đã đặt: {schedule.so_cho_da_dat}/{schedule.so_cho_toi_da}
                        </span>
                        <span className="text-success">Còn lại: {schedule.so_cho_con_lai}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-end gap-2">
                        <Select
                          className="h-9 w-[150px] min-w-0 py-1.5 text-sm"
                          options={Object.values(SCHEDULE_STATUS).map((item) => ({ value: item, label: item }))}
                          value={schedule.trang_thai}
                          disabled={actionLoading === String(schedule.ma_lich)}
                          onChange={(e) => handleStatusChange(schedule, e.target.value)}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => handleViewBookings(schedule)}
                          >
                            <Eye size={15} />
                            Chi tiết
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-8 w-8 px-0"
                            onClick={() => startEditSchedule(schedule)}
                            title="Sửa lịch"
                            aria-label="Sửa lịch"
                          >
                            <Pencil size={15} />
                          </Button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 border-t border-border bg-slate-50">
          <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
        </div>
      </div>

      {(selectedScheduleDetail || detailLoading) && (
        <section className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="border-b border-border bg-slate-50 px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary-600">Chi tiết người đặt</p>
              <h2 className="mt-1 text-base font-bold text-text-primary">
                {detailSummary?.ten_tour || "Đang tải lịch tour..."}
              </h2>
              {detailSummary?.ma_lich && (
                <p className="mt-1 text-sm text-text-secondary">
                  Lịch #{detailSummary.ma_lich} · {formatDate(detailSummary.ngay_khoi_hanh)} - {formatDate(detailSummary.ngay_ket_thuc)}
                </p>
              )}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={closeScheduleDetail}>
              <X size={16} />
              Đóng
            </Button>
          </div>

          {detailLoading ? (
            <div className="py-10">
              <LoadingSpinner label="Đang tải danh sách người đặt..." />
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {detailError && (
                <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error">
                  {detailError}
                </div>
              )}

              {detailSummary && (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">Ghế đã đặt</p>
                    <p className="mt-1 text-lg font-black text-primary-700">
                      {detailSummary.so_cho_da_dat || 0}/{detailSummary.so_cho_toi_da || 0}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">Còn lại</p>
                    <p className="mt-1 text-lg font-black text-success">{detailSummary.so_cho_con_lai || 0}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">Booking</p>
                    <p className="mt-1 text-lg font-black text-text-primary">{detailSummary.tong_booking || detailBookings.length}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">Đã thu</p>
                    <p className="mt-1 text-base font-black text-primary-700">{formatCurrency(detailSummary.tong_da_thanh_toan)}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">Còn lại</p>
                    <p className="mt-1 text-base font-black text-amber-600">{formatCurrency(detailSummary.tong_con_lai)}</p>
                  </div>
                </div>
              )}

              {detailBookings.length === 0 ? (
                <EmptyState title="Chưa có người đặt" description="Lịch tour này chưa phát sinh booking nào." />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Người đặt</th>
                        <th className="px-4 py-3">Ngày đặt</th>
                        <th className="px-4 py-3">Liên hệ</th>
                        <th className="px-4 py-3 text-center">Số khách</th>
                        <th className="px-4 py-3">Hành khách</th>
                        <th className="px-4 py-3">Thanh toán</th>
                        <th className="px-4 py-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {detailBookings.map((booking) => (
                        <tr key={booking.ma_dat_tour} className="align-top">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openBookingDetail(booking)}
                              className="font-bold text-primary-700 hover:underline"
                              title="Xem chi tiết booking"
                            >
                              #{booking.ma_booking || booking.ma_dat_tour}
                            </button>
                            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                              <UserRound size={14} className="text-primary-500" />
                              {booking.ten_lien_he || booking.ten_khach_hang || "-"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Tài khoản: {booking.ten_khach_hang || "-"}</p>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {formatDate(booking.ngay_dat)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="space-y-1 text-sm text-slate-600">
                              <p className="flex items-center gap-1.5">
                                <Phone size={14} className="text-slate-400" />
                                {booking.sdt_lien_he || booking.sdt_tai_khoan || "-"}
                              </p>
                              <p className="flex items-center gap-1.5">
                                <Mail size={14} className="text-slate-400" />
                                {booking.email_lien_he || booking.email_tai_khoan || "-"}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <p className="font-black text-text-primary">{booking.tong_so_khach || 0}</p>
                            <p className="text-xs text-slate-500">
                              {booking.so_nguoi_lon || 0} lớn, {booking.so_tre_em || 0} trẻ
                            </p>
                          </td>
                          <td className="px-4 py-3 min-w-[260px]">
                            {booking.hanh_khach?.length ? (
                              <div className="space-y-2">
                                {booking.hanh_khach.map((passenger) => (
                                  <div key={passenger.ma_hanh_khach} className="rounded-lg bg-slate-50 px-3 py-2">
                                    <p className="font-semibold text-text-primary">{passenger.ho_ten}</p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                      {passenger.loai_khach || "-"} · {passenger.gioi_tinh || "-"} · {passenger.so_giay_to || "Chưa có giấy tờ"}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400">Chưa nhập hành khách</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-text-primary">{formatCurrency(booking.tong_tien)}</p>
                            <p className="mt-1 text-xs text-success">Đã thu: {formatCurrency(booking.da_thanh_toan)}</p>
                            <p className="text-xs text-amber-600">Còn lại: {formatCurrency(booking.con_lai)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <BadgeStatus status={booking.trang_thai_booking} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {(selectedBookingDetail || bookingDetailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-text-primary">Chi tiết booking</h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {selectedBookingDetail?.ma_booking || (selectedBookingDetail?.ma_dat_tour ? `#${selectedBookingDetail.ma_dat_tour}` : "Đang tải...")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingDetail(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                title="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            {bookingDetailLoading ? (
              <div className="py-10">
                <LoadingSpinner label="Đang tải chi tiết booking..." />
              </div>
            ) : selectedBookingDetail ? (
              <div className="max-h-[calc(90vh-76px)] overflow-y-auto p-5">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Khách hàng</p>
                    <p className="mt-2 font-bold text-text-primary">{selectedBookingDetail.ten_lien_he || selectedBookingDetail.ten_khach_hang}</p>
                    <p className="mt-1 text-sm text-text-secondary">{selectedBookingDetail.email_lien_he || selectedBookingDetail.email_tai_khoan}</p>
                    <p className="text-sm text-text-secondary">{selectedBookingDetail.sdt_lien_he || selectedBookingDetail.sdt_tai_khoan}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Thanh toán</p>
                    <p className="mt-2 font-black text-primary-700">{formatCurrency(selectedBookingDetail.da_thanh_toan)} / {formatCurrency(selectedBookingDetail.tong_tien)}</p>
                    <p className="mt-1 text-sm text-amber-600">Còn lại: {formatCurrency(selectedBookingDetail.con_lai)}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Trạng thái</p>
                    <div className="mt-2"><BadgeStatus status={selectedBookingDetail.trang_thai_booking} /></div>
                    <p className="mt-2 text-sm text-text-secondary">Ngày đặt: {formatDate(selectedBookingDetail.ngay_dat)}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Hành khách</h3>
                    <div className="mt-3 space-y-2">
                      {(selectedBookingDetail.hanh_khach || []).map((passenger) => (
                        <div key={passenger.ma_hanh_khach} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                          <p className="font-semibold text-text-primary">{passenger.ho_ten}</p>
                          <p className="text-text-secondary">{passenger.loai_khach || "-"} · {passenger.gioi_tinh || "-"} · {passenger.so_giay_to || "Chưa có giấy tờ"}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Lịch sử thanh toán</h3>
                    <div className="mt-3 space-y-2">
                      {(selectedBookingDetail.thanh_toan || []).length === 0 ? (
                        <p className="text-sm text-text-secondary">Chưa có thanh toán.</p>
                      ) : (
                        selectedBookingDetail.thanh_toan.map((payment) => (
                          <div key={payment.ma_thanh_toan} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-bold text-text-primary">{formatCurrency(payment.so_tien)}</p>
                              <BadgeStatus status={payment.trang_thai_thanh_toan} />
                            </div>
                            <p className="mt-1 text-text-secondary">{payment.phuong_thuc} · {payment.loai_thanh_toan}</p>
                            {payment.ma_giao_dich && <p className="text-text-secondary">Mã GD: {payment.ma_giao_dich}</p>}
                            {payment.noi_dung_chuyen_khoan && <p className="text-text-secondary">Nội dung: {payment.noi_dung_chuyen_khoan}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

