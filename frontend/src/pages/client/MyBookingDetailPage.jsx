import { ArrowLeft, Ban, CreditCard, Info, MapPin, Calendar, Users, Phone, Mail, Clock } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { bookingApi } from "../../api/bookingApi";
import { paymentApi } from "../../api/paymentApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import ConfirmModal from "../../components/common/ConfirmModal";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Textarea from "../../components/common/Textarea";
import Button from "../../components/common/Button";
import { getErrorMessage, getItems, getPayload } from "../../utils/apiResponse";
import { BOOKING_STATUS } from "../../utils/constants";
import { formatCurrency, formatDate, formatDateTime } from "../../utils/formatters";

const finalStatuses = [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.COMPLETED];

function getDaysBeforeDeparture(dateValue) {
  if (!dateValue) return null;

  const today = new Date();
  const departureDate = new Date(dateValue);

  if (Number.isNaN(departureDate.getTime())) return null;

  today.setHours(0, 0, 0, 0);
  departureDate.setHours(0, 0, 0, 0);

  return Math.ceil((departureDate - today) / (1000 * 60 * 60 * 24));
}

export default function MyBookingDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadDetail() {
    const [bookingResponse, paymentResponse] = await Promise.all([
      bookingApi.getMyBookingDetail(id),
      paymentApi.getPaymentsByBooking(id).catch(() => null),
    ]);

    const payload = getPayload(bookingResponse);
    setDetail(payload);
    setPayments(getItems(paymentResponse || payload?.thanh_toan || [], ["thanh_toan"]));
  }

  useEffect(() => {
    let alive = true;

    async function run() {
      try {
        setLoading(true);
        await loadDetail();
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải chi tiết booking."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    run();

    return () => {
      alive = false;
    };
  }, [id]);

  const booking = detail?.booking || detail;
  const passengers = useMemo(() => detail?.hanh_khach || booking?.hanh_khach || [], [booking, detail]);
  const histories = useMemo(() => detail?.lich_su_trang_thai || [], [detail]);
  const daysBeforeDeparture = getDaysBeforeDeparture(booking?.ngay_khoi_hanh);
  const isCancellationTimeValid = daysBeforeDeparture !== null && daysBeforeDeparture >= 20;
  const canCancel = booking?.ma_dat_tour && !finalStatuses.includes(booking?.trang_thai_booking) && isCancellationTimeValid;
  const canPay =
    booking?.ma_dat_tour &&
    !finalStatuses.includes(booking?.trang_thai_booking) &&
    Number(booking?.so_tien_con_lai || 0) > 0;

  async function handleCancel() {
    if (!cancelReason.trim()) {
      setError("Vui lòng nhập lý do hủy booking.");
      return;
    }

    try {
      setSubmitting(true);
      await bookingApi.cancelBooking(id, { ly_do_huy: cancelReason.trim() });
      setCancelOpen(false);
      setCancelReason("");
      await loadDetail();
    } catch (err) {
      setError(getErrorMessage(err, "Hủy booking thất bại."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải chi tiết booking..." />
    </div>
  );

  if (error && !booking) {
    return (
      <div className="py-10 page-container">
        <EmptyState title="Không thể tải booking" description={error} />
      </div>
    );
  }

  return (
    <div className="page-container py-8 space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
        <Link to="/my-bookings" className="inline-flex items-center gap-2 text-[14px] font-semibold text-text-secondary hover:text-primary-700 transition-colors mb-6">
          <ArrowLeft size={16} />
          Trở về danh sách booking
        </Link>
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Booking #{booking?.ma_dat_tour}</h1>
              <BadgeStatus status={booking?.trang_thai_booking} />
            </div>
            <p className="text-base font-bold text-primary-700">{booking?.ten_tour || "Chi tiết tour đã đặt"}</p>
            <p className="mt-1 text-sm text-text-secondary">Ngày đặt: {formatDateTime(booking?.ngay_dat)}</p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            {canCancel && (
              <Button type="button" variant="outline" className="border-error text-error hover:bg-error/5" onClick={() => setCancelOpen(true)}>
                <Ban size={18} className="mr-2" />
                Hủy booking
              </Button>
            )}
            {canPay && (
              <Link to={`/payment/${booking.ma_dat_tour}`} className="btn-primary shadow-primary-600/20 shadow-md">
                <CreditCard size={18} className="mr-2" />
                Thanh toán ngay
              </Link>
            )}
          </div>
        </div>
        {!canCancel && booking?.ma_dat_tour && !finalStatuses.includes(booking?.trang_thai_booking) && !isCancellationTimeValid && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            Booking dưới 20 ngày trước ngày khởi hành, vui lòng liên hệ công ty để được hỗ trợ.
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error flex items-start gap-3">
          <Info size={20} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
        <div className="space-y-8">
          {/* Thông tin chuyến đi & Liên hệ */}
          <div className="bg-white rounded-lg border border-border overflow-hidden shadow-sm">
            <h2 className="text-xl font-bold text-text-primary p-4 sm:p-4 border-b border-border bg-slate-50">
              Thông tin chuyến đi & Liên hệ
            </h2>
            
            <div className="p-4 sm:p-4 grid sm:grid-cols-2 gap-4">
              {/* Cột 1: Thông tin tour */}
              <div className="space-y-5">
                <h3 className="text-[14px] font-bold uppercase tracking-wider text-slate-400">Hành trình</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Calendar className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Khởi hành</p>
                      <p className="font-semibold text-text-primary">{formatDate(booking?.ngay_khoi_hanh)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Kết thúc</p>
                      <p className="font-semibold text-text-primary">{formatDate(booking?.ngay_ket_thuc)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Số lượng khách</p>
                      <p className="font-semibold text-text-primary">{booking?.so_nguoi_lon || 0} người lớn, {booking?.so_tre_em || 0} trẻ em</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Cột 2: Người liên hệ */}
              <div className="space-y-5">
                <h3 className="text-[14px] font-bold uppercase tracking-wider text-slate-400">Người đại diện</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Users className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Họ tên</p>
                      <p className="font-semibold text-text-primary">{booking?.ten_lien_he || "-"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Điện thoại</p>
                      <p className="font-semibold text-text-primary">{booking?.sdt_lien_he || "-"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="text-primary-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-[13px] text-text-secondary">Email</p>
                      <p className="font-semibold text-text-primary">{booking?.email_lien_he || "-"}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {booking?.ghi_chu && (
                <div className="sm:col-span-2 pt-6 border-t border-slate-100">
                  <h3 className="text-[14px] font-bold uppercase tracking-wider text-slate-400 mb-2">Ghi chú booking</h3>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm text-text-secondary whitespace-pre-line border border-slate-100">
                    {booking.ghi_chu}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Hành khách */}
          <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
            <h2 className="text-xl font-bold text-text-primary p-4 sm:p-4 border-b border-border bg-slate-50 flex justify-between items-center">
              <span>Danh sách hành khách</span>
              <span className="text-sm font-semibold bg-white border border-border px-3 py-1 rounded-full text-slate-600">
                {passengers.length} khách
              </span>
            </h2>
            
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-white border-b border-slate-200 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Họ tên</th>
                    <th className="px-4 py-3">Phân loại</th>
                    <th className="px-4 py-3">Ngày sinh</th>
                    <th className="px-4 py-3">Giấy tờ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {passengers.map((passenger, index) => (
                    <tr key={passenger.ma_hanh_khach || index} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 font-bold text-text-primary flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs text-slate-500 font-semibold">{index + 1}</span>
                        {passenger.ho_ten}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">{passenger.loai_khach}</td>
                      <td className="px-4 py-3 text-text-secondary">{formatDate(passenger.ngay_sinh)}</td>
                      <td className="px-4 py-3 text-text-secondary">{passenger.so_giay_to || "Không có"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside className="space-y-8 lg:sticky lg:top-28">
          {/* Tổng tiền */}
          <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
            <div className="p-4 sm:p-4 border-b border-border bg-slate-900 text-white text-center">
              <p className="text-primary-100 mb-1">Tổng tiền thanh toán</p>
              <p className="text-2xl font-black text-white">{formatCurrency(booking?.tong_tien)}</p>
            </div>
            <div className="space-y-2 px-4 py-3 text-sm font-medium text-text-secondary">
              <div className="flex justify-between gap-3">
                <span>Đã thanh toán</span>
                <span className="font-bold text-success">{formatCurrency(booking?.so_tien_da_thanh_toan)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Còn lại</span>
                <span className="font-bold text-amber-600">{formatCurrency(booking?.so_tien_con_lai)}</span>
              </div>
            </div>
            <div className="border-t border-border px-4 py-3 text-sm text-text-secondary">
              <p className="font-bold text-text-primary">Giá áp dụng tại thời điểm đặt</p>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between gap-3">
                  <span>Người lớn</span>
                  <span className="font-semibold text-text-primary">{formatCurrency(booking?.gia_nguoi_lon_ap_dung)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Trẻ em</span>
                  <span className="font-semibold text-text-primary">{formatCurrency(booking?.gia_tre_em_ap_dung)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Phụ thu phòng đơn</span>
                  <span className="font-semibold text-text-primary">{formatCurrency(booking?.phu_thu_phong_don_ap_dung)}</span>
                </div>
              </div>
            </div>
            {Number(booking?.phu_thu || 0) > 0 && (
              <div className="border-t border-border px-4 py-3 text-sm font-medium text-text-secondary">
                Đã bao gồm phụ thu phòng đơn: <span className="font-bold text-text-primary">{formatCurrency(booking.phu_thu)}</span>
              </div>
            )}
          </div>

          {booking?.trang_thai_booking === BOOKING_STATUS.CANCELLED && (
            <div className="rounded-lg border border-error/20 bg-error/5 p-4 text-sm text-error shadow-sm">
              <h2 className="text-base font-bold">Thông tin hủy booking</h2>
              <p className="mt-2">
                Ngày hủy: <span className="font-bold">{formatDateTime(booking?.ngay_huy)}</span>
              </p>
              <p className="mt-1">
                Lý do: <span className="font-bold">{booking?.ly_do_huy || "Không có"}</span>
              </p>
            </div>
          )}

          {/* Lịch sử thanh toán */}
          <div className="bg-white rounded-lg border border-border shadow-sm p-4 sm:p-4">
            <h2 className="text-xl font-bold text-text-primary mb-6">Lịch sử giao dịch</h2>
            <div className="space-y-4">
              {payments.length === 0 ? (
                <EmptyState title="Chưa có thanh toán" />
              ) : (
                payments.map((payment) => (
                  <div key={payment.ma_thanh_toan} className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-primary-700 text-lg">{formatCurrency(payment.so_tien)}</p>
                          <p className="text-sm font-medium text-text-primary mt-0.5">{payment.loai_thanh_toan} - {payment.phuong_thuc}</p>
                        </div>
                        <BadgeStatus status={payment.trang_thai_thanh_toan} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Lịch sử trạng thái */}
          <div className="bg-white rounded-lg border border-border shadow-sm p-4 sm:p-4">
            <h2 className="text-xl font-bold text-text-primary mb-6">Tiến trình booking</h2>
            <div className="space-y-0 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-slate-200">
              {histories.length === 0 ? (
                <div className="pl-8 relative"><p className="text-sm text-text-secondary">Chưa có lịch sử trạng thái.</p></div>
              ) : (
                histories.map((item, index) => (
                  <div key={item.ma_lich_su} className="relative flex items-start gap-4 mb-6 last:mb-0">
                    <div className="w-9 h-9 rounded-full bg-white border-2 border-primary-500 shadow-sm flex items-center justify-center shrink-0 z-10 text-primary-600 relative">
                      <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                    </div>
                    <div className="flex-1 pt-2">
                      <p className="font-bold text-sm text-text-primary">
                        {item.trang_thai_cu ? `${item.trang_thai_cu} → ` : ""}{item.trang_thai_moi}
                      </p>
                      <p className="text-sm text-text-secondary mt-1">{formatDateTime(item.thoi_gian)}</p>
                      {item.ghi_chu && <p className="text-[14px] text-slate-600 bg-slate-50 border border-slate-100 p-3 rounded-xl mt-2">{item.ghi_chu}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Hủy booking"
        description="Lưu ý: Hủy booking có thể mất phí tùy theo quy định của tour. Vui lòng nhập lý do để chúng tôi có thể hỗ trợ tốt nhất."
        confirmText="Xác nhận hủy"
        onCancel={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={submitting}
      >
        <div className="mt-4">
          <label className="block text-[14px] font-semibold text-slate-700 mb-2">Lý do hủy tour <span className="text-error">*</span></label>
          <Textarea
            placeholder="Ví dụ: Bận việc đột xuất, đổi kế hoạch..."
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            rows={4}
          />
        </div>
      </ConfirmModal>
    </div>
  );
}
