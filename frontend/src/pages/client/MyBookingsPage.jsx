import { CreditCard, Eye, Ticket, Calendar, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingApi } from "../../api/bookingApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getErrorMessage, getItems } from "../../utils/apiResponse";
import { BOOKING_STATUS } from "../../utils/constants";
import { formatCurrency, formatDate } from "../../utils/formatters";

const nonPayableStatuses = [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.COMPLETED];

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadBookings() {
      try {
        setLoading(true);
        const response = await bookingApi.getMyBookings();
        if (alive) setBookings(getItems(response));
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải danh sách booking."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadBookings();

    return () => {
      alive = false;
    };
  }, []);

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải danh sách booking của bạn..." />
    </div>
  );

  return (
    <div className="page-container py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-4 rounded-lg border border-border shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Booking của tôi</h1>
          <p className="mt-2 text-text-secondary">Theo dõi các tour đã đặt, trạng thái thanh toán và thông tin khởi hành.</p>
        </div>
        <div className="flex items-center gap-3 bg-primary-50 px-4 py-3 rounded-xl text-primary-700 font-semibold">
          <Ticket size={20} />
          <span>{bookings.length} booking</span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error">
          {error}
        </div>
      )}

      {!error && bookings.length === 0 ? (
        <div className="bg-white rounded-lg border border-border py-10 shadow-sm">
          <EmptyState 
            title="Chưa có booking nào" 
            description="Bạn có thể chọn tour phù hợp và tạo booking đầu tiên để trải nghiệm dịch vụ." 
          />
          <div className="mt-5 flex justify-center">
            <Link to="/tours" className="btn-primary text-sm">
              Khám phá các tour ngay
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <div key={booking.ma_dat_tour} className="bg-white rounded-lg border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="p-4 sm:p-4 border-b border-border bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-white text-primary-700 font-bold px-4 py-2 rounded-xl border border-border shadow-sm">
                    #{booking.ma_dat_tour}
                  </div>
                  <div className="text-sm text-text-secondary">
                    Đặt ngày: <span className="font-semibold text-text-primary">{formatDate(booking.ngay_dat)}</span>
                  </div>
                </div>
                <BadgeStatus status={booking.trang_thai_booking} />
              </div>
              
              <div className="p-4 sm:p-4 grid md:grid-cols-[1fr_220px] gap-4 items-center">
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-text-primary line-clamp-2">
                    {booking.ten_tour || "Tour du lịch"}
                  </h3>
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-3">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Calendar size={18} className="text-primary-600" />
                      <span>Khởi hành: <strong className="text-text-primary">{formatDate(booking.ngay_khoi_hanh)}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Users size={18} className="text-primary-600" />
                      <span>Số khách: <strong className="text-text-primary">{booking.tong_so_nguoi || 0}</strong></span>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col md:items-end gap-4 md:border-l border-border md:pl-6">
                  <div className="text-left md:text-right">
                    <p className="text-sm text-text-secondary mb-1">Tổng tiền</p>
                    <p className="text-xl font-black text-primary-700">{formatCurrency(booking.tong_tien)}</p>
                    <p className="mt-1 text-xs font-semibold text-success">
                      Đã thanh toán: {formatCurrency(booking.so_tien_da_thanh_toan)}
                    </p>
                    <p className="text-xs font-semibold text-amber-600">
                      Còn lại: {formatCurrency(booking.so_tien_con_lai)}
                    </p>
                  </div>
                  
                  <div className="flex w-full sm:w-auto gap-2">
                    <Link className="btn-secondary flex-1 justify-center px-4" to={`/my-bookings/${booking.ma_dat_tour}`} title="Xem chi tiết">
                      <Eye size={18} className="mr-1.5" /> Chi tiết
                    </Link>
                    {!nonPayableStatuses.includes(booking.trang_thai_booking) && (
                      <Link className="btn-primary flex-1 justify-center px-4 shadow-primary-600/20 shadow-md" to={`/payment/${booking.ma_dat_tour}`} title="Thanh toán">
                        <CreditCard size={18} className="mr-1.5" /> Thanh toán
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
