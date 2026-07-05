import { Eye, Plus, Map, Briefcase, Calendar } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { tourRequestApi } from "../../api/tourRequestApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getErrorMessage, getItems } from "../../utils/apiResponse";
import { formatCurrency, formatDate } from "../../utils/formatters";

export default function MyTourRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadRequests() {
      try {
        setLoading(true);
        const response = await tourRequestApi.getMyTourRequests();
        if (alive) setRequests(getItems(response));
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải yêu cầu tour đoàn."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadRequests();

    return () => {
      alive = false;
    };
  }, []);

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải yêu cầu tour đoàn của bạn..." />
    </div>
  );

  return (
    <div className="page-container py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-4 rounded-lg border border-border shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Yêu cầu thiết kế tour</h1>
          <p className="mt-2 text-text-secondary">Theo dõi trạng thái tư vấn, báo giá và tour riêng được thiết kế riêng cho đoàn của bạn.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-primary-50 px-4 py-3 rounded-xl text-primary-700 font-semibold flex items-center gap-2">
            <Briefcase size={20} />
            <span>{requests.length} yêu cầu</span>
          </div>
          <Link className="btn-primary" to="/tour-requests">
            <Plus size={18} className="mr-1" />
            Tạo yêu cầu mới
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error flex items-start gap-3 shadow-sm">
          <p>{error}</p>
        </div>
      )}

      {!error && requests.length === 0 ? (
        <div className="bg-white rounded-lg border border-border py-10 shadow-sm">
          <EmptyState 
            title="Chưa có yêu cầu thiết kế tour" 
            description="Bạn có thể gửi yêu cầu thiết kế tour riêng đầu tiên để chúng tôi tư vấn và báo giá chi tiết." 
          />
          <div className="mt-5 flex justify-center">
            <Link to="/tour-requests" className="btn-primary text-sm shadow-lg shadow-primary-600/20">
              Gửi yêu cầu thiết kế tour ngay
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {requests.map((request) => (
            <div key={request.ma_yeu_cau} className="bg-white rounded-lg border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="p-4 sm:p-4 border-b border-border bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-white text-primary-700 font-bold px-4 py-2 rounded-xl border border-border shadow-sm flex items-center gap-2">
                    Mã YC: #{request.ma_yeu_cau}
                  </div>
                  <div className="text-sm text-text-secondary hidden sm:block">
                    Gửi ngày: <span className="font-semibold text-text-primary">{formatDate(request.ngay_gui)}</span>
                  </div>
                </div>
                <BadgeStatus status={request.trang_thai} />
              </div>
              
              <div className="p-4 sm:p-4 grid md:grid-cols-[1fr_180px] gap-4 items-center">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-text-primary flex items-start gap-2">
                    <Map className="text-primary-600 mt-1 shrink-0" size={20} />
                    <span className="line-clamp-2">{request.dia_diem_mong_muon}</span>
                  </h3>
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-3 pl-7">
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Calendar size={18} className="text-slate-400" />
                      <span>Dự kiến: <strong className="text-text-primary">{formatDate(request.ngay_du_kien)}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-text-secondary">
                      <Briefcase size={18} className="text-slate-400" />
                      <span>Quy mô: <strong className="text-text-primary">{request.so_luong_khach} khách</strong></span>
                    </div>
                    {request.ngan_sach_du_kien && (
                      <div className="flex items-center gap-2 text-sm text-text-secondary">
                        <span className="text-slate-400 font-serif italic text-lg leading-none pt-1">đ</span>
                        <span>Ngân sách/khách: <strong className="text-primary-700">{formatCurrency(request.ngan_sach_du_kien)}</strong></span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex md:justify-end md:border-l border-border md:pl-6">
                  <Link className="btn-secondary w-full justify-center px-6 shadow-sm hover:shadow-md transition-shadow" to={`/my-tour-requests/${request.ma_yeu_cau}`}>
                    <Eye size={18} className="mr-2" /> Xem tiến độ
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
