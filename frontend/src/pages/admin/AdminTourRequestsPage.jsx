import { Calendar as CalendarIcon, Briefcase, Eye, Phone, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminMasterDataApi } from "../../api/adminMasterDataApi";
import { adminTourRequestApi } from "../../api/adminTourRequestApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import Select from "../../components/common/Select";
import Textarea from "../../components/common/Textarea";
import { getErrorMessage, getItems, getPagination, getPayload } from "../../utils/apiResponse";
import { TOUR_REQUEST_STATUS } from "../../utils/constants";
import { formatCurrency, formatDate } from "../../utils/formatters";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.values(TOUR_REQUEST_STATUS).map((status) => ({ value: status, label: status })),
];

const TOUR_STATUS_OPTIONS = ["Đang hoạt động", "Tạm ngưng", "Ngừng bán"];

const INITIAL_PRIVATE_TOUR_FORM = {
  ma_danh_muc: "",
  ten_tour: "",
  mo_ta: "",
  lich_trinh_chi_tiet: "",
  so_ngay: 3,
  so_dem: 2,
  co_may_bay: false,
  khach_san_mo_ta: "",
  phuong_tien_mo_ta: "",
  dich_vu_bao_gom: "",
  dich_vu_khong_bao_gom: "",
  quy_dinh_tour: "",
  hinh_dai_dien: "",
  trang_thai: TOUR_STATUS_OPTIONS[0],
  dia_diems: [],
};

const CREATABLE_REQUEST_STATUSES = [
  TOUR_REQUEST_STATUS.WAITING,
  TOUR_REQUEST_STATUS.PROCESSING,
  TOUR_REQUEST_STATUS.QUOTED,
];

function normalizePrivateTourDestinations(items = []) {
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

  return normalized.map((item, index) => ({ ...item, thu_tu_tham_quan: index + 1 }));
}

export default function AdminTourRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [creatingTour, setCreatingTour] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [privateTourForm, setPrivateTourForm] = useState(INITIAL_PRIVATE_TOUR_FORM);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadRequests(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await adminTourRequestApi.getTourRequests({
        page: nextPage,
        limit: pagination.limit,
        keyword: keyword || undefined,
        status: status || undefined,
      });

      setRequests(getItems(response));
      setPagination(getPagination(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải yêu cầu tour đoàn."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests(page);
  }, [page, keyword, status]);

  useEffect(() => {
    let alive = true;

    async function loadMasterData() {
      try {
        const [categoryResponse, destinationResponse] = await Promise.all([
          adminMasterDataApi.getCategories({ page: 1, limit: 100 }),
          adminMasterDataApi.getDestinations({ page: 1, limit: 300 }),
        ]);
        if (alive) {
          setCategories(getItems(categoryResponse));
          setDestinations(getItems(destinationResponse));
        }
      } catch {
        if (alive) {
          setCategories([]);
          setDestinations([]);
        }
      }
    }

    loadMasterData();
    return () => {
      alive = false;
    };
  }, []);

  const summary = useMemo(() => {
    return requests.reduce(
      (acc, item) => {
        acc.guests += Number(item.so_luong_khach || 0);
        if ([TOUR_REQUEST_STATUS.WAITING, TOUR_REQUEST_STATUS.PROCESSING].includes(item.trang_thai)) acc.pending += 1;
        return acc;
      },
      { guests: 0, pending: 0 }
    );
  }, [requests]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  async function handleStatusChange(request, nextStatus) {
    if (!nextStatus || nextStatus === request.trang_thai) return;

    try {
      setActionLoading(String(request.ma_yeu_cau));
      setError("");
      setMessage("");
      await adminTourRequestApi.updateTourRequestStatus(request.ma_yeu_cau, { trang_thai: nextStatus });
      setMessage(`Đã cập nhật yêu cầu #${request.ma_yeu_cau}.`);
      await loadRequests(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái yêu cầu."));
    } finally {
      setActionLoading("");
    }
  }

  function buildPrivateTourForm(request) {
    return {
      ...INITIAL_PRIVATE_TOUR_FORM,
      ma_danh_muc: categories[0]?.ma_danh_muc || "",
      ten_tour: request?.dia_diem_mong_muon ? `Tour riêng ${request.dia_diem_mong_muon}` : "",
      mo_ta: request?.yeu_cau_khac || "",
      lich_trinh_chi_tiet: request?.dia_diem_mong_muon
        ? `Ngày 1: Khởi hành và tham quan ${request.dia_diem_mong_muon}.`
        : "",
    };
  }

  async function openRequestDetail(request) {
    try {
      setDetailLoading(true);
      setError("");
      const response = await adminTourRequestApi.getTourRequestDetail(request.ma_yeu_cau);
      const detail = getPayload(response);
      setSelectedRequest(detail);
      setPrivateTourForm(buildPrivateTourForm(detail));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải chi tiết yêu cầu tour đoàn."));
    } finally {
      setDetailLoading(false);
    }
  }

  function updatePrivateTourField(name, value) {
    setPrivateTourForm((current) => ({ ...current, [name]: value }));
  }

  function canCreatePrivateTour(request) {
    return Boolean(request && !request.ma_tour && CREATABLE_REQUEST_STATUSES.includes(request.trang_thai));
  }

  function togglePrivateTourDestination(destination) {
    const destinationId = Number(destination.ma_dia_diem);
    setPrivateTourForm((current) => {
      const exists = current.dia_diems.some((item) => Number(item.ma_dia_diem) === destinationId);
      const next = exists
        ? current.dia_diems.filter((item) => Number(item.ma_dia_diem) !== destinationId)
        : [
            ...current.dia_diems,
            {
              ma_dia_diem: destinationId,
              thu_tu_tham_quan: current.dia_diems.length + 1,
              la_dia_diem_chinh: current.dia_diems.length === 0,
            },
          ];
      return { ...current, dia_diems: normalizePrivateTourDestinations(next) };
    });
  }

  function setPrivateTourPrimaryDestination(destinationId) {
    const primaryId = Number(destinationId);
    setPrivateTourForm((current) => ({
      ...current,
      dia_diems: normalizePrivateTourDestinations(
        current.dia_diems.map((item) => ({
          ...item,
          la_dia_diem_chinh: Number(item.ma_dia_diem) === primaryId,
        })),
      ),
    }));
  }

  function getStatusOptionsForRequest(request) {
    return Object.values(TOUR_REQUEST_STATUS)
      .filter((item) => item !== TOUR_REQUEST_STATUS.CREATED_TOUR || request?.ma_tour)
      .map((item) => ({ value: item, label: item }));
  }

  async function handleCreatePrivateTour(event) {
    event.preventDefault();
    if (!selectedRequest) return;

    if (!privateTourForm.ma_danh_muc || !privateTourForm.ten_tour || !privateTourForm.mo_ta || !privateTourForm.lich_trinh_chi_tiet) {
      setError("Vui lòng nhập đủ danh mục, tên tour, mô tả và lịch trình chi tiết.");
      return;
    }

    if (Number(privateTourForm.so_ngay) <= 0 || Number(privateTourForm.so_dem) < 0) {
      setError("Số ngày và số đêm không hợp lệ.");
      return;
    }

    const diaDiems = normalizePrivateTourDestinations(privateTourForm.dia_diems);
    if (diaDiems.length === 0) {
      setError("Vui lòng chọn ít nhất một địa điểm tham quan.");
      return;
    }

    if (diaDiems.filter((item) => item.la_dia_diem_chinh).length !== 1) {
      setError("Vui lòng chọn đúng một địa điểm chính.");
      return;
    }

    try {
      setCreatingTour(true);
      setError("");
      setMessage("");
      await adminTourRequestApi.createPrivateTourFromRequest(selectedRequest.ma_yeu_cau, {
        ...privateTourForm,
        ma_danh_muc: Number(privateTourForm.ma_danh_muc),
        so_ngay: Number(privateTourForm.so_ngay),
        so_dem: Number(privateTourForm.so_dem),
        co_may_bay: Boolean(privateTourForm.co_may_bay),
        dia_diems: diaDiems,
      });
      setMessage(`Đã tạo tour riêng từ yêu cầu #${selectedRequest.ma_yeu_cau}.`);
      setSelectedRequest(null);
      await loadRequests(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tạo tour riêng từ yêu cầu này."));
    } finally {
      setCreatingTour(false);
    }
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Yêu cầu thiết kế tour</h1>
        </div>
        <Button variant="outline" className="bg-white" onClick={() => loadRequests(page)}>
          Tải lại
        </Button>
      </div>

      {(error || message) && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
          error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
        }`}>
          {error || message}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Tổng yêu cầu</p>
          <p className="text-xl font-black text-text-primary mt-1">{pagination.total}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Cần xử lý trang này</p>
          <p className="text-xl font-black text-amber-600 mt-1">{summary.pending}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Tổng khách dự kiến</p>
          <p className="text-xl font-black text-primary-600 mt-1">{summary.guests}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-base font-bold text-text-primary">Danh sách yêu cầu</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form onSubmit={handleSearch} className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm khách hàng, điện thoại, điểm đến..."
                className="pl-10 h-9 bg-white"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </form>
            <Select
              className="h-9 py-2 min-w-44"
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
            <LoadingSpinner label="Đang tải yêu cầu tour đoàn..." />
          </div>
        ) : requests.length === 0 ? (
          <div className="py-10">
            <EmptyState title="Chưa có yêu cầu" description="Không tìm thấy yêu cầu tour đoàn phù hợp." />
          </div>
        ) : (
          <div className="overflow-hidden">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[9%] px-4 py-3">Mã YC</th>
                  <th className="w-[20%] px-4 py-3">Khách hàng</th>
                  <th className="w-[21%] px-4 py-3">Điểm đến</th>
                  <th className="w-[14%] px-4 py-3">Nhu cầu</th>
                  <th className="w-[12%] px-4 py-3">Trạng thái</th>
                  <th className="w-[24%] px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {requests.map((request) => (
                  <tr key={request.ma_yeu_cau} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-bold text-primary-700 bg-primary-50 px-2 py-1 rounded-md text-sm">
                        REQ-{request.ma_yeu_cau}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-text-primary">{request.ten_khach_hang}</p>
                      <p className="text-[13px] text-text-secondary flex items-center gap-1 mt-0.5">
                        <Phone size={12} /> {request.so_dien_thoai}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-700 max-w-[220px] truncate" title={request.dia_diem_mong_muon}>
                      {request.dia_diem_mong_muon}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md font-semibold text-slate-700 text-[13px]">
                        <Briefcase size={14} />
                        {request.so_luong_khach} khách
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-text-secondary text-[13px]">
                        <CalendarIcon size={14} className="text-slate-400" />
                        <span>{formatDate(request.ngay_du_kien)}</span>
                      </div>
                      <p className="mt-1 text-[13px] font-semibold text-text-primary">
                        {request.ngan_sach_du_kien ? formatCurrency(request.ngan_sach_du_kien) : "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <BadgeStatus status={request.trang_thai} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openRequestDetail(request)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary-200 text-primary-700 transition-colors hover:bg-primary-50"
                          title="Xem chi tiết yêu cầu"
                        >
                          <Eye size={17} />
                        </button>
                        {canCreatePrivateTour(request) && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 whitespace-nowrap"
                            onClick={() => openRequestDetail(request)}
                          >
                            <Plus size={15} />
                            Tạo tour riêng
                          </Button>
                        )}
                        {request.ma_tour && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 whitespace-nowrap"
                            onClick={() => openRequestDetail(request)}
                            title="Xem tour riêng đã tạo"
                          >
                            Xem tour riêng
                          </Button>
                        )}
                        <Select
                          className="h-9 py-1.5 min-w-36 text-sm"
                          options={getStatusOptionsForRequest(request)}
                          value={request.trang_thai}
                          disabled={actionLoading === String(request.ma_yeu_cau)}
                          onChange={(e) => handleStatusChange(request, e.target.value)}
                        />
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

      {(selectedRequest || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-text-primary">Chi tiết yêu cầu tour đoàn</h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {selectedRequest ? `REQ-${selectedRequest.ma_yeu_cau}` : "Đang tải..."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                title="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12">
                <LoadingSpinner label="Đang tải chi tiết yêu cầu..." />
              </div>
            ) : selectedRequest ? (
              <div className="max-h-[calc(90vh-76px)] overflow-y-auto p-5">
                <div className="grid gap-4 lg:grid-cols-3">
                  <section className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Khách hàng</p>
                    <p className="mt-2 text-base font-bold text-text-primary">{selectedRequest.ten_khach_hang}</p>
                    <p className="mt-1 text-sm text-text-secondary">{selectedRequest.so_dien_thoai}</p>
                    <p className="text-sm text-text-secondary">{selectedRequest.email || "-"}</p>
                  </section>
                  <section className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Nhu cầu</p>
                    <p className="mt-2 text-base font-bold text-text-primary">{selectedRequest.dia_diem_mong_muon}</p>
                    <p className="mt-1 text-sm text-text-secondary">{selectedRequest.so_luong_khach} khách</p>
                    <p className="text-sm text-text-secondary">Dự kiến: {formatDate(selectedRequest.ngay_du_kien)}</p>
                  </section>
                  <section className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Trạng thái</p>
                    <div className="mt-2"><BadgeStatus status={selectedRequest.trang_thai} /></div>
                    <p className="mt-3 text-sm text-text-secondary">Ngày gửi: {formatDate(selectedRequest.ngay_gui)}</p>
                    <p className="text-sm text-text-secondary">Ngân sách: {selectedRequest.ngan_sach_du_kien ? formatCurrency(selectedRequest.ngan_sach_du_kien) : "-"}</p>
                  </section>
                </div>

                <section className="mt-4 rounded-lg border border-border p-4">
                  <h3 className="font-bold text-text-primary">Yêu cầu khác</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-text-secondary">
                    {selectedRequest.yeu_cau_khac || "Không có yêu cầu khác."}
                  </p>
                </section>

                {selectedRequest.ma_tour ? (
                  <section className="mt-4 rounded-lg border border-success/20 bg-success/5 p-4 text-success">
                    <h3 className="font-bold">Đã tạo tour riêng</h3>
                    <p className="mt-1 text-sm">Mã tour: #{selectedRequest.ma_tour} - {selectedRequest.ten_tour || "Tour riêng"}</p>
                  </section>
                ) : !canCreatePrivateTour(selectedRequest) ? (
                  <section className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-medium text-text-secondary">
                    Yêu cầu này đang ở trạng thái {selectedRequest.trang_thai}, không thể tạo tour riêng.
                  </section>
                ) : (
                  <form onSubmit={handleCreatePrivateTour} className="mt-4 rounded-lg border border-border p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Plus size={18} className="text-primary-600" />
                      <h3 className="font-bold text-text-primary">Tạo tour riêng từ yêu cầu này</h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Danh mục <span className="text-error">*</span></label>
                        <Select
                          value={privateTourForm.ma_danh_muc}
                          onChange={(event) => updatePrivateTourField("ma_danh_muc", event.target.value)}
                          options={[
                            { value: "", label: "Chọn danh mục" },
                            ...categories.map((category) => ({ value: category.ma_danh_muc, label: category.ten_danh_muc })),
                          ]}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Trạng thái</label>
                        <Select
                          value={privateTourForm.trang_thai}
                          onChange={(event) => updatePrivateTourField("trang_thai", event.target.value)}
                          options={TOUR_STATUS_OPTIONS.map((item) => ({ value: item, label: item }))}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Tên tour <span className="text-error">*</span></label>
                        <Input
                          value={privateTourForm.ten_tour}
                          onChange={(event) => updatePrivateTourField("ten_tour", event.target.value)}
                          placeholder="Tên tour riêng"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Số ngày</label>
                        <Input
                          type="number"
                          min="1"
                          value={privateTourForm.so_ngay}
                          onChange={(event) => updatePrivateTourField("so_ngay", event.target.value)}
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Số đêm</label>
                        <Input
                          type="number"
                          min="0"
                          value={privateTourForm.so_dem}
                          onChange={(event) => updatePrivateTourField("so_dem", event.target.value)}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Mô tả <span className="text-error">*</span></label>
                        <Textarea
                          rows={3}
                          value={privateTourForm.mo_ta}
                          onChange={(event) => updatePrivateTourField("mo_ta", event.target.value)}
                          placeholder="Mô tả tour riêng"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Lịch trình chi tiết <span className="text-error">*</span></label>
                        <Textarea
                          rows={4}
                          value={privateTourForm.lich_trinh_chi_tiet}
                          onChange={(event) => updatePrivateTourField("lich_trinh_chi_tiet", event.target.value)}
                          placeholder="Ngày 1: ...&#10;Ngày 2: ..."
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <label className="block text-sm font-semibold text-slate-700">
                            Địa điểm tham quan <span className="text-error">*</span>
                          </label>
                          <span className="text-xs font-semibold text-text-secondary">
                            Đã chọn {privateTourForm.dia_diems.length}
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
                              const selected = privateTourForm.dia_diems.some((item) => Number(item.ma_dia_diem) === destinationId);
                              const primaryId = privateTourForm.dia_diems.find((item) => item.la_dia_diem_chinh)?.ma_dia_diem;

                              return (
                                <div key={destination.ma_dia_diem} className="flex items-center gap-3 rounded-md bg-white px-3 py-2 text-sm shadow-sm">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-600"
                                    checked={selected}
                                    onChange={() => togglePrivateTourDestination(destination)}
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
                                      name="private_primary_destination"
                                      className="h-3.5 w-3.5 border-slate-300 text-primary-600 focus:ring-primary-600"
                                      disabled={!selected}
                                      checked={Number(primaryId) === destinationId}
                                      onChange={() => setPrivateTourPrimaryDestination(destinationId)}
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
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Khách sạn</label>
                        <Input
                          value={privateTourForm.khach_san_mo_ta}
                          onChange={(event) => updatePrivateTourField("khach_san_mo_ta", event.target.value)}
                          placeholder="Mô tả khách sạn"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Phương tiện</label>
                        <Input
                          value={privateTourForm.phuong_tien_mo_ta}
                          onChange={(event) => updatePrivateTourField("phuong_tien_mo_ta", event.target.value)}
                          placeholder="Xe du lịch, máy bay..."
                        />
                      </div>
                      <label className="sm:col-span-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(privateTourForm.co_may_bay)}
                          onChange={(event) => updatePrivateTourField("co_may_bay", event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-primary-600"
                        />
                        Có bao gồm máy bay
                      </label>
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Button type="submit" disabled={creatingTour}>
                        <Plus size={17} />
                        {creatingTour ? "Đang tạo..." : "Tạo tour riêng"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

