import { ArrowLeft, CalendarDays, MapPin, Users, Mail, Phone, Clock, Wallet, ExternalLink, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { tourRequestApi } from "../../api/tourRequestApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getErrorMessage, getPayload } from "../../utils/apiResponse";
import { formatCurrency, formatDate } from "../../utils/formatters";

export default function MyTourRequestDetailPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadDetail() {
      try {
        setLoading(true);
        const response = await tourRequestApi.getMyTourRequestDetail(id);
        if (alive) setRequest(getPayload(response));
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải chi tiết yêu cầu."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadDetail();

    return () => {
      alive = false;
    };
  }, [id]);

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải chi tiết yêu cầu..." />
    </div>
  );
  
  if (error) return (
    <div className="page-container py-10">
      <EmptyState title="Không thể tải yêu cầu" description={error} />
    </div>
  );
  
  if (!request) return (
    <div className="page-container py-10">
      <EmptyState title="Không tìm thấy yêu cầu" />
    </div>
  );

  return (
    <div className="page-container py-8 space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
        <Link to="/my-tour-requests" className="inline-flex items-center gap-2 text-[14px] font-semibold text-text-secondary hover:text-primary-700 transition-colors mb-6">
          <ArrowLeft size={16} />
          Trở về danh sách yêu cầu
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Yêu cầu #{request.ma_yeu_cau}</h1>
              <BadgeStatus status={request.trang_thai} />
            </div>
            <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary">
              <Clock size={16} />
              Thời gian gửi: {formatDate(request.ngay_gui)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <div className="space-y-8">
          {/* Thông tin chuyến đi */}
          <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
            <h2 className="text-xl font-bold text-text-primary p-4 sm:p-4 border-b border-border bg-slate-50 flex items-center gap-2">
              <Sparkles className="text-primary-600" />
              Chi tiết yêu cầu thiết kế
            </h2>
            
            <div className="p-4 sm:p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                    <MapPin className="text-primary-600" size={20} />
                  </div>
                  <div>
                    <p className="text-[13px] text-text-secondary font-medium mb-0.5">Địa điểm mong muốn</p>
                    <p className="font-bold text-text-primary text-sm">{request.dia_diem_mong_muon || "-"}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                    <CalendarDays className="text-primary-600" size={20} />
                  </div>
                  <div>
                    <p className="text-[13px] text-text-secondary font-medium mb-0.5">Ngày khởi hành dự kiến</p>
                    <p className="font-bold text-text-primary text-sm">{formatDate(request.ngay_du_kien) || "-"}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                    <Users className="text-primary-600" size={20} />
                  </div>
                  <div>
                    <p className="text-[13px] text-text-secondary font-medium mb-0.5">Quy mô đoàn</p>
                    <p className="font-bold text-text-primary text-sm">{request.so_luong_khach ? `${request.so_luong_khach} khách` : "-"}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                    <Wallet className="text-primary-600" size={20} />
                  </div>
                  <div>
                    <p className="text-[13px] text-text-secondary font-medium mb-0.5">Ngân sách dự kiến/khách</p>
                    <p className="font-bold text-primary-700 text-sm">{formatCurrency(request.ngan_sach_du_kien) || "Chưa xác định"}</p>
                  </div>
                </div>
              </div>

              {request.yeu_cau_khac && (
                <div className="mt-4">
                  <h3 className="text-[14px] font-bold uppercase tracking-wider text-slate-400 mb-3">Yêu cầu bổ sung</h3>
                  <div className="bg-amber-50 p-4 rounded-lg text-sm text-amber-900 border border-amber-100 whitespace-pre-line leading-relaxed">
                    {request.yeu_cau_khac}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-8 lg:sticky lg:top-28">
          {/* Kết quả tư vấn */}
          {request.ma_tour && (
            <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-lg border border-primary-500 shadow-xl shadow-primary-900/20 p-4 sm:p-4 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Sparkles size={100} />
              </div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-[13px] font-bold uppercase tracking-wider mb-4 border border-white/30 backdrop-blur-sm">
                  Đã có thiết kế tour
                </div>
                <h2 className="text-xl font-black mb-2 leading-tight">{request.ten_tour || `Tour riêng mã #${request.ma_tour}`}</h2>
                <p className="text-primary-100 text-sm mb-6">Chúng tôi đã thiết kế thành công hành trình dựa trên yêu cầu của bạn.</p>
                <Link className="btn-primary bg-white text-primary-700 hover:bg-slate-50 w-full justify-center shadow-lg group" to={`/tours/${request.ma_tour}`}>
                  Xem chi tiết lịch trình <ExternalLink size={18} className="ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          {/* Thông tin liên hệ */}
          <div className="bg-white rounded-lg border border-border shadow-sm p-4 sm:p-4">
            <h2 className="text-base font-bold text-text-primary mb-6">Thông tin liên hệ</h2>
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-bold">
                  {request.ten_khach_hang?.[0]?.toUpperCase() || "C"}
                </div>
                <div>
                  <p className="text-[13px] text-text-secondary font-medium">Đại diện</p>
                  <p className="font-bold text-text-primary">{request.ten_khach_hang}</p>
                </div>
              </div>
              
              <div className="h-px bg-slate-100"></div>
              
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-[13px] text-text-secondary font-medium">Số điện thoại</p>
                  <p className="font-bold text-text-primary">{request.so_dien_thoai || "-"}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-[13px] text-text-secondary font-medium">Email</p>
                  <p className="font-bold text-text-primary break-all">{request.email || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
