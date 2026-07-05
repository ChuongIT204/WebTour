import {
  Clock,
  DollarSign,
  FileCheck2,
  Map,
  PlaneTakeoff,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { adminBookingApi } from "../../api/adminBookingApi";
import { adminDashboardApi } from "../../api/adminDashboardApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getErrorMessage, getItems, getPayload } from "../../utils/apiResponse";
import { formatCurrency, formatDate } from "../../utils/formatters";

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="bg-white p-4 rounded-lg border border-border shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-text-secondary font-medium text-[14px] mb-1">{label}</p>
          <p className="text-xl font-black text-text-primary">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${bg} ${color}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const currentYear = new Date().getFullYear();
  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [pendingActions, setPendingActions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [overviewRes, revenueRes, schedulesRes, bookingsRes, pendingRes] = await Promise.all([
        adminDashboardApi.getOverview(),
        adminDashboardApi.getRevenue({ year: currentYear }),
        adminDashboardApi.getUpcomingSchedules({ limit: 5 }),
        adminBookingApi.getBookings({ page: 1, limit: 5 }),
        adminDashboardApi.getPendingActions(),
      ]);

      setOverview(getPayload(overviewRes));
      setRevenue(getPayload(revenueRes)?.revenueByMonth || []);
      setUpcomingSchedules(getItems(schedulesRes));
      setRecentBookings(getItems(bookingsRes));
      setPendingActions(getPayload(pendingRes));
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải dữ liệu dashboard."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const revenueByMonth = useMemo(() => {
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      const found = revenue.find((item) => Number(item.thang) === month);
      return {
        thang: month,
        so_giao_dich: Number(found?.so_giao_dich || 0),
        doanh_thu: Number(found?.doanh_thu || 0),
      };
    });
  }, [revenue]);

  const maxRevenue = useMemo(() => {
    return Math.max(...revenueByMonth.map((item) => Number(item.doanh_thu || 0)), 1);
  }, [revenueByMonth]);

  const totalRevenueChart = useMemo(() => {
    return revenueByMonth.reduce((sum, item) => sum + Number(item.doanh_thu || 0), 0);
  }, [revenueByMonth]);

  const chartScaleLabel = useMemo(() => {
    return maxRevenue > 1 ? formatCurrency(maxRevenue) : "0 đ";
  }, [maxRevenue]);

  if (loading) {
    return (
      <div className="py-10">
        <LoadingSpinner label="Đang tải dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">Tổng quan hệ thống</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium bg-white px-4 py-2 rounded-xl border border-border shadow-sm">
            <Clock size={16} className="text-primary-600" />
            <span>{new Date().toLocaleTimeString("vi-VN")}</span>
          </div>
          <Button variant="outline" className="bg-white" onClick={loadDashboard}>
            <RefreshCw size={18} />
            Làm mới
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={DollarSign}
          label="Doanh thu đã xác nhận"
          value={formatCurrency(overview?.tong_doanh_thu_da_xac_nhan)}
          color="text-emerald-600"
          bg="bg-emerald-100"
        />
        <StatCard
          icon={Map}
          label="Tour đang hoạt động"
          value={overview?.tong_tour_dang_hoat_dong || 0}
          color="text-primary-600"
          bg="bg-primary-100"
        />
        <StatCard
          icon={Users}
          label="Tổng khách hàng"
          value={overview?.tong_khach_hang || 0}
          color="text-amber-600"
          bg="bg-amber-100"
        />
        <StatCard
          icon={PlaneTakeoff}
          label="Booking hiệu lực"
          value={overview?.tong_booking_hieu_luc || 0}
          color="text-blue-600"
          bg="bg-blue-100"
        />
      </div>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-4 items-start">
        <div className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <TrendingUp className="text-primary-600" size={20} />
              Doanh thu năm {currentYear}
            </h2>
            <div className="text-right">
              <p className="text-xs font-semibold text-text-secondary">Tổng trên biểu đồ</p>
              <p className="text-sm font-black text-primary-700">{formatCurrency(totalRevenueChart)}</p>
            </div>
          </div>
          <div className="mb-2 flex justify-between text-xs font-semibold text-text-secondary">
            <span>0 đ</span>
            <span>{chartScaleLabel}</span>
          </div>
          <div className="h-[300px] w-full rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-4">
            <div className="flex h-full items-end justify-between gap-2">
            {revenueByMonth.map((item) => {
              const amount = Number(item.doanh_thu || 0);
              const height = amount > 0 ? Math.max((amount / maxRevenue) * 100, 8) : 2;
              return (
                <div key={item.thang} className="group flex h-full w-full min-w-0 flex-col items-center justify-end gap-2">
                  <div className="relative flex h-full w-full items-end overflow-visible rounded-t-lg bg-white shadow-inner">
                    {amount > 0 && (
                      <div className="absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-bold text-white shadow-lg group-hover:block">
                        T{item.thang}: {formatCurrency(amount)}
                      </div>
                    )}
                    <div
                      className={`${amount > 0 ? "bg-primary-600 group-hover:bg-primary-700" : "bg-slate-300"} w-full rounded-t-lg transition-all`}
                      style={{ height: `${height}%` }}
                      title={`T${item.thang}: ${formatCurrency(amount)}`}
                    />
                  </div>
                  <span className={`text-[11px] font-bold ${amount > 0 ? "text-primary-700" : "text-slate-400"}`}>T{item.thang}</span>
                  <span className="h-4 text-[10px] font-semibold text-slate-500">
                    {amount > 0 ? formatCurrency(amount).replace(" đ", "") : "0"}
                  </span>
                </div>
              );
            })}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="text-base font-bold text-text-primary">Việc cần xử lý</h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="rounded-lg bg-amber-50 border border-amber-100 p-4">
              <p className="text-sm font-semibold text-amber-700">Thanh toán chờ xác nhận</p>
              <p className="text-xl font-black text-text-primary mt-1">
                {pendingActions?.thanh_toan_cho_xac_nhan?.length || overview?.so_thanh_toan_cho_xac_nhan || 0}
              </p>
            </div>
            <div className="rounded-lg bg-primary-50 border border-primary-100 p-4">
              <p className="text-sm font-semibold text-primary-700">Yêu cầu tour đoàn</p>
              <p className="text-xl font-black text-text-primary mt-1">
                {pendingActions?.yeu_cau_tour_doan_cho_xu_ly?.length || overview?.so_yeu_cau_tour_doan_cho_xu_ly || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-600">Tiền còn lại phải thu</p>
              <p className="text-xl font-black text-text-primary mt-1">{formatCurrency(overview?.tong_tien_con_lai_phai_thu)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="text-base font-bold text-text-primary">Booking mới nhất</h2>
          </div>
          {recentBookings.length === 0 ? (
            <EmptyState title="Chưa có booking" description="Không có đơn đặt tour nào trong hệ thống." />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((booking) => (
                <div key={booking.ma_dat_tour} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-bold text-text-primary truncate">{booking.ten_lien_he || booking.ten_khach_hang}</p>
                    <p className="text-sm text-text-secondary truncate">{booking.ten_tour}</p>
                    <p className="text-sm font-semibold text-primary-700 mt-1">{formatCurrency(booking.tong_tien)}</p>
                  </div>
                  <BadgeStatus status={booking.trang_thai_booking} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="text-base font-bold text-text-primary">Lịch khởi hành gần nhất</h2>
          </div>
          {upcomingSchedules.length === 0 ? (
            <EmptyState title="Chưa có lịch sắp khởi hành" description="Không tìm thấy lịch tour trong thời gian tới." />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingSchedules.map((schedule) => (
                <div key={schedule.ma_lich} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-bold text-text-primary truncate">{schedule.ten_tour}</p>
                    <p className="text-sm text-text-secondary">{formatDate(schedule.ngay_khoi_hanh)}</p>
                    <div className="mt-1 space-y-0.5 text-sm font-semibold">
                      <p className="text-primary-700">Đã đặt: {schedule.so_cho_da_dat}/{schedule.so_cho_toi_da}</p>
                      <p className="text-success">Còn lại: {schedule.so_cho_con_lai}</p>
                    </div>
                  </div>
                  <FileCheck2 className="text-primary-500 shrink-0" size={22} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

