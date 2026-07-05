import { Calendar as CalendarIcon, Download, Eye, Search, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminBookingApi } from "../../api/adminBookingApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import Select from "../../components/common/Select";
import { getErrorMessage, getItems, getPagination, getPayload } from "../../utils/apiResponse";
import { BOOKING_STATUS } from "../../utils/constants";
import { formatCurrency, formatDate, formatDateTime } from "../../utils/formatters";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...Object.values(BOOKING_STATUS).map((status) => ({ value: status, label: status })),
];

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadBookings(nextPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await adminBookingApi.getBookings({
        page: nextPage,
        limit: pagination.limit,
        keyword: keyword || undefined,
        status: status || undefined,
      });

      setBookings(getItems(response));
      setPagination(getPagination(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách booking."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings(page);
  }, [page, keyword, status]);

  const summary = useMemo(() => {
    return bookings.reduce(
      (acc, booking) => {
        acc.totalAmount += Number(booking.tong_tien || 0);
        acc.paid += Number(booking.da_thanh_toan || 0);
        if (booking.trang_thai_booking === BOOKING_STATUS.WAITING_CONFIRMATION) acc.waitingConfirmation += 1;
        if (booking.trang_thai_booking === BOOKING_STATUS.CONFIRMED) acc.confirmed += 1;
        return acc;
      },
      { totalAmount: 0, paid: 0, waitingConfirmation: 0, confirmed: 0 }
    );
  }, [bookings]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
  }

  async function handleStatusChange(booking, nextStatus) {
    if (!nextStatus || nextStatus === booking.trang_thai_booking) return;

    try {
      setActionLoading(String(booking.ma_dat_tour));
      setError("");
      setMessage("");
      await adminBookingApi.updateBookingStatus(booking.ma_dat_tour, {
        trang_thai_booking: nextStatus,
        ghi_chu: "Admin cập nhật từ trang quản trị",
      });
      setMessage(`Đã cập nhật booking ${booking.ma_booking || booking.ma_dat_tour}.`);
      await loadBookings(page);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể cập nhật trạng thái booking."));
    } finally {
      setActionLoading("");
    }
  }

  async function openBookingDetail(booking) {
    try {
      setDetailLoading(true);
      setError("");
      const response = await adminBookingApi.getBookingDetail(booking.ma_dat_tour);
      setSelectedBooking(getPayload(response));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải chi tiết booking."));
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Quản lý Booking</h1>
        </div>
        <Button variant="outline" className="bg-white" onClick={() => loadBookings(page)}>
          <Download size={18} />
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

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Tổng booking</p>
          <p className="text-xl font-black text-text-primary mt-1">{pagination.total}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Chờ xác nhận</p>
          <p className="text-xl font-black text-amber-600 mt-1">{summary.waitingConfirmation}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Đã xác nhận</p>
          <p className="text-xl font-black text-emerald-600 mt-1">{summary.confirmed}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
          <p className="text-text-secondary font-medium text-[13px]">Đã thu trang này</p>
          <p className="text-xl font-black text-primary-600 mt-1">{formatCurrency(summary.paid)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50">
          <h2 className="text-base font-bold text-text-primary">Danh sách đơn đặt tour</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form onSubmit={handleSearch} className="relative w-full sm:w-64 xl:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <Input
                placeholder="Tìm mã booking, tên khách, tour..."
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
            <LoadingSpinner label="Đang tải booking..." />
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-10">
            <EmptyState title="Chưa có booking" description="Không tìm thấy booking phù hợp bộ lọc hiện tại." />
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[16%] px-4 py-3">Mã đơn</th>
                  <th className="w-[18%] px-4 py-3">Khách hàng</th>
                  <th className="w-[25%] px-4 py-3">Tour đăng ký</th>
                  <th className="w-[11%] px-4 py-3">Ngày đặt</th>
                  <th className="w-[15%] px-4 py-3">Thanh toán</th>
                  <th className="w-[15%] px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {bookings.map((booking) => (
                  <tr key={booking.ma_dat_tour} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="block max-w-full truncate rounded-md bg-primary-50 px-2.5 py-1 text-sm font-bold text-primary-700" title={booking.ma_booking || `#${booking.ma_dat_tour}`}>
                        {booking.ma_booking || `#${booking.ma_dat_tour}`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="truncate font-bold text-text-primary" title={booking.ten_lien_he || booking.ten_khach_hang}>
                        {booking.ten_lien_he || booking.ten_khach_hang}
                      </p>
                      <p className="truncate text-[13px] text-text-secondary" title={booking.email_lien_he || booking.email_tai_khoan}>
                        {booking.email_lien_he || booking.email_tai_khoan}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="truncate font-medium text-text-primary" title={booking.ten_tour}>{booking.ten_tour}</p>
                      <p className="text-[13px] text-text-secondary">{booking.tong_so_khach} khách</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-text-secondary text-[14px]">
                        <CalendarIcon size={14} className="shrink-0" />
                        <span>{formatDate(booking.ngay_dat)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Wallet size={15} className="shrink-0 text-primary-500" />
                        <div className="min-w-0">
                          <p className="font-bold text-text-primary">{formatCurrency(booking.tong_tien)}</p>
                          <p className="truncate text-[12px] text-text-secondary">Đã thu {formatCurrency(booking.da_thanh_toan)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openBookingDetail(booking)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary-200 text-primary-700 transition-colors hover:bg-primary-50"
                          title="Xem chi tiết booking"
                        >
                          <Eye size={17} />
                        </button>
                        <Select
                          className="h-9 min-w-0 py-1.5 text-sm font-semibold"
                          options={Object.values(BOOKING_STATUS).map((item) => ({ value: item, label: item }))}
                          value={booking.trang_thai_booking}
                          disabled={actionLoading === String(booking.ma_dat_tour)}
                          onChange={(e) => handleStatusChange(booking, e.target.value)}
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

      {(selectedBooking || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-text-primary">Chi tiết booking</h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {selectedBooking?.ma_booking || (selectedBooking?.ma_dat_tour ? `#${selectedBooking.ma_dat_tour}` : "Đang tải...")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                title="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12">
                <LoadingSpinner label="Đang tải chi tiết booking..." />
              </div>
            ) : selectedBooking ? (
              <div className="max-h-[calc(90vh-76px)] overflow-y-auto p-5">
                <div className="grid gap-4 lg:grid-cols-4">
                  <div className="rounded-lg border border-border bg-slate-50 p-4 lg:col-span-2">
                    <p className="text-xs font-bold uppercase text-slate-500">Khách hàng</p>
                    <p className="mt-2 text-base font-bold text-text-primary">{selectedBooking.ten_lien_he || selectedBooking.ten_khach_hang}</p>
                    <p className="mt-1 text-sm text-text-secondary">{selectedBooking.email_lien_he || selectedBooking.email_tai_khoan}</p>
                    <p className="text-sm text-text-secondary">{selectedBooking.sdt_lien_he || selectedBooking.sdt_tai_khoan}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Trạng thái</p>
                    <div className="mt-2"><BadgeStatus status={selectedBooking.trang_thai_booking} /></div>
                  </div>
                  <div className="rounded-lg border border-border bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-500">Tổng tiền</p>
                    <p className="mt-2 text-xl font-black text-primary-700">{formatCurrency(selectedBooking.tong_tien)}</p>
                    <p className="mt-1 text-sm text-text-secondary">Đã thu {formatCurrency(selectedBooking.da_thanh_toan)}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Thông tin tour</h3>
                    <div className="mt-3 space-y-2 text-sm text-text-secondary">
                      <p><span className="font-semibold text-text-primary">Tour:</span> {selectedBooking.ten_tour}</p>
                      <p><span className="font-semibold text-text-primary">Lịch:</span> #{selectedBooking.ma_lich}</p>
                      <p><span className="font-semibold text-text-primary">Khởi hành:</span> {formatDate(selectedBooking.ngay_khoi_hanh)} - {formatDate(selectedBooking.ngay_ket_thuc)}</p>
                      <p><span className="font-semibold text-text-primary">Số khách:</span> {selectedBooking.so_nguoi_lon} người lớn, {selectedBooking.so_tre_em} trẻ em</p>
                      <p><span className="font-semibold text-text-primary">Phụ thu phòng đơn:</span> {formatCurrency(selectedBooking.phu_thu_phong_don_ap_dung || selectedBooking.phu_thu)}</p>
                    </div>
                  </section>

                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Giá áp dụng</h3>
                    <div className="mt-3 space-y-2 text-sm text-text-secondary">
                      <p><span className="font-semibold text-text-primary">Người lớn:</span> {formatCurrency(selectedBooking.gia_nguoi_lon_ap_dung)}</p>
                      <p><span className="font-semibold text-text-primary">Trẻ em:</span> {formatCurrency(selectedBooking.gia_tre_em_ap_dung)}</p>
                      <p><span className="font-semibold text-text-primary">Còn lại:</span> {formatCurrency(selectedBooking.con_lai)}</p>
                      <p><span className="font-semibold text-text-primary">Ngày đặt:</span> {formatDateTime(selectedBooking.ngay_dat)}</p>
                      {selectedBooking.ly_do_huy && <p><span className="font-semibold text-text-primary">Lý do hủy:</span> {selectedBooking.ly_do_huy}</p>}
                    </div>
                  </section>
                </div>

                <section className="mt-4 rounded-lg border border-border p-4">
                  <h3 className="font-bold text-text-primary">Danh sách hành khách</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Họ tên</th>
                          <th className="px-3 py-2">Ngày sinh</th>
                          <th className="px-3 py-2">Giới tính</th>
                          <th className="px-3 py-2">Loại khách</th>
                          <th className="px-3 py-2">Số giấy tờ</th>
                          <th className="px-3 py-2">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedBooking.hanh_khach || []).map((passenger) => (
                          <tr key={passenger.ma_hanh_khach}>
                            <td className="px-3 py-2 font-semibold text-text-primary">{passenger.ho_ten}</td>
                            <td className="px-3 py-2">{formatDate(passenger.ngay_sinh)}</td>
                            <td className="px-3 py-2">{passenger.gioi_tinh || "-"}</td>
                            <td className="px-3 py-2">{passenger.loai_khach || "-"}</td>
                            <td className="px-3 py-2">{passenger.so_giay_to || "-"}</td>
                            <td className="px-3 py-2">{passenger.ghi_chu || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Thanh toán</h3>
                    <div className="mt-3 space-y-3">
                      {(selectedBooking.thanh_toan || []).length === 0 ? (
                        <p className="text-sm text-text-secondary">Chưa có thanh toán.</p>
                      ) : (
                        selectedBooking.thanh_toan.map((payment) => (
                          <div key={payment.ma_thanh_toan} className="rounded-lg bg-slate-50 px-3 py-2">
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-bold text-text-primary">{formatCurrency(payment.so_tien)}</p>
                              <BadgeStatus status={payment.trang_thai_thanh_toan} />
                            </div>
                            <p className="mt-1 text-sm text-text-secondary">{payment.phuong_thuc} · {payment.loai_thanh_toan} · {formatDateTime(payment.ngay_thanh_toan)}</p>
                            {payment.ma_giao_dich && <p className="text-sm text-text-secondary">Mã GD: {payment.ma_giao_dich}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="rounded-lg border border-border p-4">
                    <h3 className="font-bold text-text-primary">Lịch sử trạng thái</h3>
                    <div className="mt-3 space-y-3">
                      {(selectedBooking.lich_su_trang_thai || []).length === 0 ? (
                        <p className="text-sm text-text-secondary">Chưa có lịch sử.</p>
                      ) : (
                        selectedBooking.lich_su_trang_thai.map((item) => (
                          <div key={item.ma_lich_su} className="rounded-lg bg-slate-50 px-3 py-2">
                            <p className="text-sm font-semibold text-text-primary">
                              {item.trang_thai_cu || "-"} → {item.trang_thai_moi}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">{formatDateTime(item.thoi_gian)} · {item.ten_nguoi_thuc_hien || "Hệ thống"}</p>
                            {item.ghi_chu && <p className="mt-1 text-sm text-text-secondary">{item.ghi_chu}</p>}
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

