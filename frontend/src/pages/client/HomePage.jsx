import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  MapPinned,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { tourApi } from "../../api/tourApi";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import TourCard from "../../components/tour/TourCard";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import { getErrorMessage, getItems } from "../../utils/apiResponse";
import { getImageUrl, handleImageError } from "../../utils/imageHelper";

const regions = [
  {
    name: "Miền Bắc",
    description: "Sapa, Hà Nội, Hạ Long, Ninh Bình và những cung đường núi rừng nhiều trải nghiệm.",
    image: "mien-bac.png",
  },
  {
    name: "Miền Trung",
    description: "Đà Nẵng, Hội An, Huế, Quy Nhơn, Phú Yên cùng đường biển đẹp và di sản văn hóa.",
    image: "mien-trung.png",
  },
  {
    name: "Miền Nam",
    description: "Phú Quốc, Cần Thơ, Cà Mau, Tây Ninh và miền Tây sông nước gần gũi.",
    image: "mien-nam.png",
  },
];

const benefits = [
  {
    icon: ShieldCheck,
    title: "Quy trình rõ ràng",
    text: "Booking, thanh toán và trạng thái được cập nhật minh bạch theo từng bước.",
  },
  {
    icon: MapPinned,
    title: "Tour trong nước chọn lọc",
    text: "Tập trung các hành trình phù hợp để demo đầy đủ nghiệp vụ du lịch Việt Nam.",
  },
  {
    icon: Building2,
    title: "Thiết kế tour đoàn",
    text: "Tiếp nhận yêu cầu đoàn từ 20 khách và hỗ trợ tạo tour riêng từ phía admin.",
  },
];

const stats = [
  { label: "Tuyến tour", value: "50+" },
  { label: "Điểm đến", value: "30+" },
  { label: "Hỗ trợ", value: "24/7" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function fetchFeaturedTours() {
      try {
        setLoading(true);
        setError("");
        const response = await tourApi.getTours({ page: 1, limit: 8 });
        if (alive) setTours(getItems(response, ["tours"]));
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải tour nổi bật."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchFeaturedTours();

    return () => {
      alive = false;
    };
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    navigate(keyword.trim() ? `/tours?keyword=${encodeURIComponent(keyword.trim())}` : "/tours");
  }

  return (
    <div className="space-y-6 lg:space-y-14">
      <section
        className="relative min-h-[520px] lg:min-h-[600px] overflow-hidden rounded-lg bg-slate-900 text-white shadow-2xl"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(2, 6, 23, 0.85), rgba(2, 132, 199, 0.45)), url("${getImageUrl("home-hero.png", "destinations")}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="flex min-h-[520px] lg:min-h-[600px] flex-col justify-between px-6 py-10 sm:px-10 lg:px-16 lg:py-10">
          <div className="max-w-3xl pt-8 lg:pt-14">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
              <Sparkles size={16} className="text-accent-yellow" />
              Website đặt tour du lịch trong nước
            </p>
            <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Khám phá Việt Nam theo cách của bạn
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Tìm tour, chọn lịch khởi hành, đặt chỗ, gửi thanh toán và theo dõi booking trong một trải nghiệm liền mạch.
            </p>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <Button as={Link} to="/tours" variant="primary" size="lg">
                Xem tour ngay
                <ArrowRight size={20} />
              </Button>
              <Button as={Link} to="/tour-requests" variant="ghost" size="lg" className="border border-white/20 bg-white/10 text-white hover:bg-white/20 backdrop-blur">
                Tư vấn tour đoàn
              </Button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end mt-16">
            <form onSubmit={handleSearch} className="rounded-lg bg-white p-4 shadow-2xl shadow-slate-950/20">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={22} />
                  <Input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    className="border-transparent bg-slate-50 pl-14 text-lg hover:bg-slate-100 focus:bg-white"
                    placeholder="Tìm tour theo tên hoặc điểm đến..."
                  />
                </div>
                <Button type="submit" variant="accent" size="lg" className="px-8 shrink-0">
                  Tìm tour
                </Button>
              </div>
            </form>

            <div className="grid grid-cols-3 gap-4 rounded-lg border border-white/15 bg-white/10 p-4 backdrop-blur shadow-lg">
              {stats.map((item) => (
                <div key={item.label} className="text-center">
                  <p className="text-2xl font-black text-white">{item.value}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-primary-200">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-wider text-primary-600">Tour nổi bật</p>
            <h2 className="mt-2 text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Hành trình đang mở bán</h2>
          </div>
          <Button as={Link} to="/tours" variant="outline" className="shrink-0">
            Xem tất cả
            <ArrowRight size={18} />
          </Button>
        </div>

        {loading && <LoadingSpinner />}
        {!loading && error && <EmptyState title="Không thể tải tour" description={error} />}
        {!loading && !error && tours.length === 0 && (
          <EmptyState title="Chưa có tour nổi bật" description="Vui lòng thêm tour ở trang quản trị để hiển thị tại đây." />
        )}
        {!loading && !error && tours.length > 0 && (
          <div className="grid gap-4 sm:gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tours.map((tour) => (
              <TourCard key={tour.ma_tour} tour={tour} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-6">
          <p className="text-[13px] font-bold uppercase tracking-wider text-primary-600">Điểm đến</p>
          <h2 className="mt-2 text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Khám phá theo khu vực</h2>
          <p className="mt-3 text-base text-text-secondary max-w-2xl">Ba miền Việt Nam với màu sắc văn hóa, ẩm thực và cảnh quan rất riêng.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {regions.map((region) => (
            <article key={region.name} className="group overflow-hidden rounded-lg border border-border bg-card shadow-sm hover:shadow-xl transition-all duration-300">
              <div className="aspect-[16/11] overflow-hidden relative">
                <div className="absolute inset-0 bg-slate-900/10 group-hover:bg-transparent transition-colors z-10" />
                <img
                  src={getImageUrl(region.image, "destinations")}
                  alt={region.name}
                  onError={handleImageError}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </div>
              <div className="p-4 sm:p-4 relative bg-card">
                <h3 className="text-2xl font-bold text-text-primary">{region.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-text-secondary">{region.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-wider text-primary-600">Vì sao chọn Tour Việt</p>
          <h2 className="mt-2 text-2xl sm:text-2xl font-black text-text-primary tracking-tight">Trải nghiệm đặt tour chuyên nghiệp</h2>
          <p className="mt-5 text-base leading-relaxed text-text-secondary">
            Giao diện khách hàng tập trung vào tìm tour, đặt chỗ và theo dõi trạng thái, trong khi admin có đủ dữ liệu để xử lý nghiệp vụ mượt mà.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="rounded-lg border border-border bg-card p-4 shadow-sm hover:shadow-md transition-shadow">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-600 shadow-sm">
                  <Icon size={28} strokeWidth={1.5} />
                </span>
                <h3 className="mt-4 text-base font-bold text-text-primary">{item.title}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">{item.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-primary-100 bg-primary-50 relative">
        <div className="absolute right-0 top-0 -translate-y-1/2 translate-x-1/3 opacity-10">
          <MapPinned size={400} />
        </div>
        <div className="relative grid gap-4 p-4 sm:p-4 lg:grid-cols-[1fr_330px] lg:items-center lg:p-16">
          <div>
            <div className="flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-primary-700 shadow-sm">
                <UsersRound size={18} />
                Tour đoàn riêng
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-success shadow-sm">
                <CheckCircle2 size={18} />
                Từ 20 khách
              </span>
            </div>
            <h2 className="mt-5 text-xl sm:text-2xl lg:text-4xl font-black tracking-tight text-text-primary">
              Có đoàn riêng? Gửi yêu cầu để được tư vấn.
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-text-secondary">
              Khách hàng nhập nhu cầu, số lượng khách, ngân sách và ngày dự kiến. Admin tiếp nhận, tư vấn, báo giá và có thể tạo tour riêng từ yêu cầu.
            </p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-xl relative z-10 border border-slate-100">
            <div className="grid gap-4 text-base">
              <p className="flex items-center gap-4 font-semibold text-text-primary">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                  <CalendarCheck size={20} />
                </span>
                Chủ động ngày khởi hành
              </p>
              <p className="flex items-center gap-4 font-semibold text-text-primary">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                  <MapPinned size={20} />
                </span>
                Tự chọn điểm đến
              </p>
              <p className="flex items-center gap-4 font-semibold text-text-primary">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                  <UsersRound size={20} />
                </span>
                Phù hợp tổ chức lớn
              </p>
            </div>
            <Button as={Link} to="/tour-requests" variant="primary" size="lg" className="mt-5 w-full">
              Gửi yêu cầu tour đoàn
              <ArrowRight size={20} />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
