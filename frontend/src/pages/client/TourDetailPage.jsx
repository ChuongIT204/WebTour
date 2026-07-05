import { CalendarDays, CheckCircle2, Hotel, Plane, Route, XCircle, MapPin, ChevronRight, Info, Tags } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { tourApi } from "../../api/tourApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";
import { getErrorMessage, getItems, getPayload } from "../../utils/apiResponse";
import { SCHEDULE_STATUS } from "../../utils/constants";
import { formatCurrency } from "../../utils/formatters";
import { formatDate } from "../../utils/formatDate";
import { getImageUrl } from "../../utils/imageHelper";

export default function TourDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tour, setTour] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("lich-trinh");

  useEffect(() => {
    let alive = true;

    async function fetchTourDetail() {
      try {
        setLoading(true);
        setError("");
        const [tourResponse, scheduleResponse] = await Promise.all([
          tourApi.getTourDetail(id),
          tourApi.getTourSchedules(id),
        ]);
        if (alive) {
          setTour(getPayload(tourResponse));
          setSchedules(getItems(scheduleResponse));
        }
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải chi tiết tour"));
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchTourDetail();

    return () => {
      alive = false;
    };
  }, [id]);

  function handleBooking(schedule) {
    sessionStorage.setItem("booking_tour_id", String(id));
    navigate(`/booking/${schedule.ma_lich}`);
  }

  function scrollToSchedules() {
    document.getElementById("schedules-section")?.scrollIntoView({ behavior: "smooth" });
  }

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải chi tiết tour..." />
    </div>
  );
  if (error) return (
    <div className="py-10">
      <EmptyState title="Không thể tải chi tiết tour" description={error} />
    </div>
  );
  if (!tour) return (
    <div className="py-10">
      <EmptyState title="Không tìm thấy tour" />
    </div>
  );

  const destinations = tour.dia_diem || tour.dia_diems || [];

  return (
    <div className="space-y-6 pb-20">
      {/* Hero Banner */}
      <section className="relative -mt-4 lg:-mt-14 h-[400px] lg:h-[500px] overflow-hidden rounded-b-[2.5rem] lg:rounded-b-[4rem] bg-slate-900 text-white shadow-xl">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${getImageUrl(tour.hinh_dai_dien, "tours")}")` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent" />
        
        <div className="absolute inset-0 flex flex-col justify-end page-container pb-12 lg:pb-16">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-4">
              <BadgeStatus status={tour.trang_thai} />
              {tour.dia_diem_chinh && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white">
                  <MapPin size={14} />
                  {tour.dia_diem_chinh}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-4xl font-black leading-tight tracking-tight text-white mb-4">
              {tour.ten_tour}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 line-clamp-2 max-w-3xl leading-relaxed">
              {tour.mo_ta || "Chưa có thông tin mô tả cho tour này."}
            </p>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1fr_330px] gap-4 items-start page-container">
        {/* Main Content (Left) */}
        <div className="space-y-8">
          
          {/* Quick Info */}
          <div className="flex flex-wrap items-center gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <CalendarDays size={24} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-text-secondary uppercase tracking-wide">Thời gian</p>
                <p className="font-bold text-text-primary">{tour.so_ngay} ngày {tour.so_dem} đêm</p>
              </div>
            </div>
            <div className="w-px h-10 bg-slate-200 hidden sm:block"></div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Plane size={24} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-text-secondary uppercase tracking-wide">Phương tiện</p>
                <p className="font-bold text-text-primary">{tour.co_may_bay ? "Có máy bay" : "Xe du lịch"}</p>
              </div>
            </div>
            <div className="w-px h-10 bg-slate-200 hidden sm:block"></div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Tags size={24} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-text-secondary uppercase tracking-wide">Danh mục</p>
                <p className="font-bold text-text-primary">{tour.ten_danh_muc || "Chưa phân loại"}</p>
              </div>
            </div>
          </div>

          {/* Destinations */}
          {destinations.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
                <Route size={20} className="text-primary-600" />
                Lộ trình tham quan
              </h2>
              <div className="flex flex-wrap gap-2">
                {destinations.map((item, index) => (
                  <div key={item.ma_dia_diem} className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-primary-300 hover:text-primary-600 transition-colors">
                      {item.ten_dia_diem}
                    </span>
                    {index < destinations.length - 1 && (
                      <ChevronRight size={16} className="text-slate-400" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
            <div className="flex border-b border-border overflow-x-auto scrollbar-hide">
              <button 
                className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'lich-trinh' ? 'border-primary-600 text-primary-600' : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-slate-50'}`}
                onClick={() => setActiveTab('lich-trinh')}
              >
                Lịch trình chi tiết
              </button>
              <button 
                className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'dich-vu' ? 'border-primary-600 text-primary-600' : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-slate-50'}`}
                onClick={() => setActiveTab('dich-vu')}
              >
                Dịch vụ & Tiện ích
              </button>
              <button 
                className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${activeTab === 'quy-dinh' ? 'border-primary-600 text-primary-600' : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-slate-50'}`}
                onClick={() => setActiveTab('quy-dinh')}
              >
                Quy định & Chính sách
              </button>
            </div>
            
            <div className="p-4 sm:p-4">
              {activeTab === 'lich-trinh' && (
                <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-headings:text-slate-900 prose-a:text-primary-600">
                  <ItineraryBlock content={tour.lich_trinh_chi_tiet} />
                </div>
              )}
              
              {activeTab === 'dich-vu' && (
                <div className="space-y-8">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <DetailBlock title="Dịch vụ bao gồm" content={tour.dich_vu_bao_gom} icon={CheckCircle2} iconClass="text-success" />
                    <DetailBlock title="Không bao gồm" content={tour.dich_vu_khong_bao_gom} icon={XCircle} iconClass="text-error" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <DetailBlock title="Khách sạn" content={tour.khach_san_mo_ta} icon={Hotel} iconClass="text-accent-blue" />
                    <DetailBlock title="Phương tiện di chuyển" content={tour.phuong_tien_mo_ta} icon={Plane} iconClass="text-accent-blue" />
                  </div>
                </div>
              )}
              
              {activeTab === 'quy-dinh' && (
                <div className="prose prose-slate max-w-none prose-p:leading-relaxed">
                  <DetailBlock content={tour.quy_dinh_tour} />
                </div>
              )}
            </div>
          </div>

          {/* Schedules */}
          <div id="schedules-section" className="rounded-lg border border-border bg-white shadow-sm overflow-hidden scroll-mt-24">
            <div className="p-4 sm:p-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-text-primary">Lịch khởi hành & Giá</h2>
                <p className="mt-1 text-sm text-text-secondary">Chọn ngày đi phù hợp với bạn</p>
              </div>
            </div>
            
            {schedules.length === 0 ? (
              <div className="p-4">
                <EmptyState title="Chưa có lịch khởi hành" description="Hiện chưa có lịch khởi hành khả dụng cho tour này." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-left text-[13px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Hành trình</th>
                      <th className="px-4 py-3">Chỗ ngồi</th>
                      <th className="px-4 py-3">Giá bán</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schedules.map((schedule) => {
                      const canBook =
                        schedule.trang_thai === SCHEDULE_STATUS.AVAILABLE &&
                        Number(schedule.so_cho_con_lai) > 0;

                      return (
                        <tr key={schedule.ma_lich} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-bold text-text-primary">{formatDate(schedule.ngay_khoi_hanh)}</div>
                            <div className="text-sm text-text-secondary mt-1">Đến: {formatDate(schedule.ngay_ket_thuc)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-text-primary">Còn {schedule.so_cho_con_lai} chỗ</div>
                            <div className="mt-1"><BadgeStatus status={schedule.trang_thai} /></div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-primary-700">{formatCurrency(schedule.gia_nguoi_lon)} <span className="text-xs font-normal text-slate-500">/ lớn</span></div>
                            <div className="text-sm font-medium text-text-secondary mt-1">{formatCurrency(schedule.gia_tre_em)} <span className="text-xs font-normal text-slate-500">/ trẻ</span></div>
                            {Number(schedule.phu_thu_phong_don) > 0 && (
                              <div className="text-xs font-medium text-amber-600 mt-1">
                                Phòng đơn: {formatCurrency(schedule.phu_thu_phong_don)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right align-middle">
                            <Button
                              variant="primary"
                              size="sm"
                              className="w-full sm:w-auto"
                              disabled={!canBook}
                              onClick={() => handleBooking(schedule)}
                            >
                              Đặt chỗ
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Booking Form (Right) */}
        <div className="lg:sticky lg:top-28 space-y-6">
          <div className="rounded-lg border border-border bg-white shadow-xl p-4 sm:p-4">
            <div className="mb-6">
              <p className="text-sm font-medium text-text-secondary">Giá tour tham khảo từ</p>
              <div className="mt-1 text-2xl font-black text-primary-700">
                {tour.gia_tu ? formatCurrency(tour.gia_tu) : "Liên hệ"}
              </div>
            </div>
            
            <div className="bg-slate-50 rounded-lg p-4 mb-6 border border-slate-100">
              <h4 className="font-bold text-sm text-text-primary mb-3 flex items-center gap-2">
                <Info size={16} className="text-primary-600" />
                Hỗ trợ đặt tour
              </h4>
              <ul className="text-sm text-text-secondary space-y-2">
                <li className="flex gap-2">
                  <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" />
                  Đặt giữ chỗ nhanh chóng
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" />
                  Thanh toán an toàn, linh hoạt
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" />
                  Xác nhận tức thì qua email
                </li>
              </ul>
            </div>
            
            <Button variant="primary" size="lg" className="w-full text-lg shadow-primary-600/20 shadow-lg hover:shadow-primary-600/40 hover:-translate-y-0.5 transition-all" onClick={scrollToSchedules}>
              Xem lịch & Đặt ngay
            </Button>
            
            <div className="mt-4 text-center">
              <Link to="/tour-requests" className="text-sm font-semibold text-primary-600 hover:text-primary-800 transition-colors">
                Bạn muốn đi tour đoàn riêng?
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailBlock({ title, content, icon: Icon, iconClass }) {
  return (
    <div>
      {title && (
        <h3 className="flex items-center gap-2 font-bold text-slate-900 text-lg mb-3">
          {Icon && <Icon size={22} className={iconClass || "text-primary-600"} />}
          {title}
        </h3>
      )}
      <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-100">
        {content || "Chưa có thông tin."}
      </div>
    </div>
  );
}

function ItineraryBlock({ content }) {
  if (!content) return <DetailBlock content={content} />;

  const normalizedContent = String(content)
    .trim()
    .replace(/\s*(?=Ngày\s+\d+\s*:)/giu, "\n");

  const days = normalizedContent
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(Ngày\s+\d+)\s*:\s*(.*)$/iu);
      return match ? { label: match[1], description: match[2] } : null;
    })
    .filter(Boolean);

  if (days.length === 0) return <DetailBlock content={content} />;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      {days.map((day, index) => (
        <div
          key={`${day.label}-${index}`}
          className="grid gap-2 border-b border-slate-200 px-4 py-4 last:border-b-0 sm:grid-cols-[76px_minmax(0,1fr)] sm:gap-4"
        >
          <p className="m-0 font-bold text-primary-700">{day.label}</p>
          <p className="m-0 text-sm leading-6 text-slate-700">
            {day.description || "Chưa có nội dung."}
          </p>
        </div>
      ))}
    </div>
  );
}
