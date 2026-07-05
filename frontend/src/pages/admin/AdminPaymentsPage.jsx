import {
  CheckCircle,
  Eye,
  Filter,
  Mail,
  Phone,
  ReceiptText,
  RefreshCw,
  Search,
  Wallet,
  X,
  XCircle,
  Calendar as CalendarIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminPaymentApi } from "../../api/adminPaymentApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Select from "../../components/common/Select";
import { getErrorMessage, getItems, getPagination, getPayload } from "../../utils/apiResponse";
import { PAYMENT_STATUS } from "../../utils/constants";
import { formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: PAYMENT_STATUS.PENDING, label: PAYMENT_STATUS.PENDING },
  { value: PAYMENT_STATUS.CONFIRMED, label: PAYMENT_STATUS.CONFIRMED },
  { value: PAYMENT_STATUS.REJECTED, label: PAYMENT_STATUS.REJECTED },
];

function ActionIconButton({ label, className = "", children, ...props }) {
  return (
    <span className="group relative inline-flex">
      <Button
        variant="outline"
        size="sm"
        className={`h-9 w-9 p-0 ${className}`}
        aria-label={label}
        {...props}
      >
        {children}
      </Button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadPayments(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await adminPaymentApi.getPayments({
        page: nextPage,
        limit: pagination.limit,
        keyword: keyword || undefined,
        status: status || undefined,
      });

      setPayments(getItems(response));
      setPagination(getPagination(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách thanh toán."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPayments(page);
  }, [page, keyword, status]);

  useEffect(() => {
    if (!selectedPayment) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closePaymentDetail();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedPayment?.ma_thanh_toan]);

  const summary = useMemo(() => {
    return payments.reduce(
      (acc, payment) => {
        const amount = Number(payment.so_tien || 0);
        acc.totalAmount += amount;

        if (payment.trang_thai_thanh_toan === PAYMENT_STATUS.CONFIRMED) {
          acc.confirmed += 1;
          acc.confirmedAmount += amount;
        }

        if (payment.trang_thai_thanh_toan === PAYMENT_STATUS.PENDING) {
          acc.pending += 1;
        }

        return acc;
      },
      { confirmed: 0, pending: 0, totalAmount: 0, confirmedAmount: 0 }
    );
  }, [payments]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  async function handlePaymentAction(payment, action) {
    const isConfirm = action === "confirm";
    const actionKey = `${action}-${payment.ma_thanh_toan}`;

    try {
      setActionLoading(actionKey);
      setError("");
      setMessage("");

      if (isConfirm) {
        await adminPaymentApi.confirmPayment(payment.ma_thanh_toan, {
          ghi_chu: "Admin xác nhận từ trang quản trị",
        });
        setMessage(`Đã xác nhận thanh toán #${payment.ma_thanh_toan}.`);
      } else {
        await adminPaymentApi.rejectPayment(payment.ma_thanh_toan, {
          ghi_chu: "Admin từ chối từ trang quản trị",
        });
        setMessage(`Đã từ chối thanh toán #${payment.ma_thanh_toan}.`);
      }

      await loadPayments(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái thanh toán."));
    } finally {
      setActionLoading("");
    }
  }

  async function handleViewDetail(payment) {
    try {
      setSelectedPayment(payment);
      setDetailLoading(true);
      setDetailError("");

      const response = await adminPaymentApi.getPaymentDetail(payment.ma_thanh_toan);
      setSelectedPayment(getPayload(response));
    } catch (err) {
      setDetailError(getErrorMessage(err, "Không thể tải chi tiết giao dịch."));
    } finally {
      setDetailLoading(false);
    }
  }

  function closePaymentDetail() {
    setSelectedPayment(null);
    setDetailError("");
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Giao dịch thanh toán</h1>
        </div>
        <Button variant="outline" className="bg-white" onClick={() => loadPayments(page)} disabled={loading}>
          <RefreshCw size={18} />
          Làm mới
        </Button>
      </div>

      {(error || message) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
          }`}
        >
          {error || message}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-text-secondary font-medium text-[13px]">Đã xác nhận</p>
            <p className="text-xl font-black text-text-primary mt-0.5">{summary.confirmed}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-text-secondary font-medium text-[13px]">Chờ xác nhận</p>
            <p className="text-xl font-black text-text-primary mt-0.5">{summary.pending}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-text-secondary font-medium text-[13px]">Tiền đã xác nhận</p>
            <p className="text-xl font-black text-text-primary mt-0.5">{formatCurrency(summary.confirmedAmount)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-base font-bold text-text-primary">Lịch sử giao dịch</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form onSubmit={handleSearch} className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm mã GD, booking, khách..."
                className="pl-10 h-9 bg-white"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </form>
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-slate-400 shrink-0" />
              <Select
                className="h-9 py-2 min-w-44"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(e) => {
                  setPage(1);
                  setStatus(e.target.value);
                }}
              />
            </div>
            <Button variant="primary" className="h-9 px-4" onClick={handleSearch}>
              Tìm kiếm
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="py-10">
            <LoadingSpinner label="Đang tải danh sách thanh toán..." />
          </div>
        ) : payments.length === 0 ? (
          <div className="py-10">
            <EmptyState title="Chưa có giao dịch" description="Không tìm thấy thanh toán phù hợp với bộ lọc hiện tại." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã giao dịch</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Phương thức</th>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Số tiền</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payments.map((payment) => {
                  const isPending = payment.trang_thai_thanh_toan === PAYMENT_STATUS.PENDING;
                  const customerName = payment.ten_lien_he || payment.ten_khach_hang || "-";
                  const customerEmail = payment.email_lien_he || payment.email_tai_khoan || "";

                  return (
                    <tr key={payment.ma_thanh_toan} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <span className="font-bold text-slate-700">#{payment.ma_thanh_toan}</span>
                          {payment.ma_giao_dich && (
                            <p className="text-[12px] text-text-secondary mt-1">{payment.ma_giao_dich}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-primary-700 bg-primary-50 px-2 py-1 rounded-md text-sm">
                          {payment.ma_booking || `#${payment.ma_dat_tour}`}
                        </span>
                        <p className="text-[13px] text-text-secondary mt-1 max-w-[220px] truncate" title={payment.ten_tour}>
                          {payment.ten_tour}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-text-primary">{customerName}</p>
                        {customerEmail && <p className="text-[13px] text-text-secondary">{customerEmail}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-700">{payment.phuong_thuc}</p>
                        <p className="text-[13px] text-text-secondary">{payment.loai_thanh_toan}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-text-secondary text-[14px]">
                          <CalendarIcon size={14} />
                          <span>{formatDateTime(payment.ngay_thanh_toan)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-text-primary">{formatCurrency(payment.so_tien)}</td>
                      <td className="px-4 py-3">
                        <BadgeStatus status={payment.trang_thai_thanh_toan} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isPending && (
                            <>
                              <ActionIconButton
                                label="Xác nhận thanh toán"
                                className="border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                                onClick={() => handlePaymentAction(payment, "confirm")}
                                disabled={Boolean(actionLoading)}
                              >
                                <CheckCircle size={18} strokeWidth={2.25} />
                              </ActionIconButton>
                              <ActionIconButton
                                label="Từ chối thanh toán"
                                className="border-error/30 text-error hover:bg-error/5"
                                onClick={() => handlePaymentAction(payment, "reject")}
                                disabled={Boolean(actionLoading)}
                              >
                                <XCircle size={18} strokeWidth={2.25} />
                              </ActionIconButton>
                            </>
                          )}
                          <ActionIconButton
                            label="Xem chi tiết giao dịch"
                            className="border-primary-300 text-primary-700 hover:bg-primary-50"
                            onClick={() => handleViewDetail(payment)}
                          >
                            <Eye size={18} strokeWidth={2.25} />
                          </ActionIconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-text-secondary bg-slate-50">
          <span>
            Trang {pagination.page} / {pagination.totalPages} - {pagination.total} giao dịch
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={pagination.page <= 1 || loading}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => setPage((prev) => Math.min(prev + 1, pagination.totalPages))}
              disabled={pagination.page >= pagination.totalPages || loading}
            >
              Tiếp
            </Button>
          </div>
        </div>
      </div>

      {selectedPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePaymentDetail();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-detail-title"
            className="max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary-600">Chi tiết giao dịch</p>
                <h2 id="payment-detail-title" className="mt-1 text-lg font-black text-text-primary">
                  Thanh toán #{selectedPayment.ma_thanh_toan}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Booking {selectedPayment.ma_booking || `#${selectedPayment.ma_dat_tour}`}
                </p>
              </div>
              <button
                type="button"
                onClick={closePaymentDetail}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Đóng chi tiết giao dịch"
                title="Đóng"
              >
                <X size={20} />
              </button>
            </header>

            {detailLoading ? (
              <div className="py-12">
                <LoadingSpinner label="Đang tải chi tiết giao dịch..." />
              </div>
            ) : (
              <div className="space-y-5 p-5">
                {detailError && (
                  <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error">
                    {detailError}
                  </div>
                )}

                <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-text-secondary">Số tiền giao dịch</p>
                    <p className="mt-1 text-2xl font-black text-primary-700">
                      {formatCurrency(selectedPayment.so_tien)}
                    </p>
                  </div>
                  <BadgeStatus status={selectedPayment.trang_thai_thanh_toan} />
                </div>

                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Tour</p>
                    <p className="mt-1 font-semibold text-text-primary">{selectedPayment.ten_tour || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Mã giao dịch ngân hàng</p>
                    <p className="mt-1 font-semibold text-text-primary">{selectedPayment.ma_giao_dich || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Phương thức</p>
                    <p className="mt-1 font-semibold text-text-primary">
                      {selectedPayment.phuong_thuc || "-"} · {selectedPayment.loai_thanh_toan || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Thời gian thanh toán</p>
                    <p className="mt-1 font-semibold text-text-primary">{formatDateTime(selectedPayment.ngay_thanh_toan)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Người liên hệ</p>
                    <p className="mt-1 font-semibold text-text-primary">
                      {selectedPayment.ten_lien_he || selectedPayment.ten_khach_hang || "-"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                      <Phone size={14} />
                      {selectedPayment.sdt_lien_he || selectedPayment.sdt_tai_khoan || "-"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
                      <Mail size={14} />
                      {selectedPayment.email_lien_he || selectedPayment.email_tai_khoan || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Thông tin xác nhận</p>
                    <p className="mt-1 font-semibold text-text-primary">{selectedPayment.ten_nguoi_xac_nhan || "Chưa xử lý"}</p>
                    <p className="mt-1 text-sm text-text-secondary">
                      {selectedPayment.ngay_xac_nhan ? formatDateTime(selectedPayment.ngay_xac_nhan) : "Chưa có thời gian xác nhận"}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
                    <ReceiptText size={16} />
                    Nội dung chuyển khoản
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-text-primary">
                    {selectedPayment.noi_dung_chuyen_khoan || "Không có nội dung chuyển khoản."}
                  </p>
                  {selectedPayment.ghi_chu && (
                    <p className="mt-3 border-t border-slate-200 pt-3 text-sm text-text-secondary">
                      Ghi chú: {selectedPayment.ghi_chu}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

