import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import BadgeStatus from "../common/BadgeStatus";
import SafeImage from "../common/SafeImage";
import { formatCurrency } from "../../utils/formatters";
import { getImageUrl } from "../../utils/imageHelper";

export default function TourCard({ tour }) {
  const price = tour?.gia_tu;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lg">
      <Link to={`/tours/${tour?.ma_tour}`} className="relative block h-[184px] overflow-hidden bg-slate-100">
        <SafeImage
          src={getImageUrl(tour?.hinh_dai_dien, "tours")}
          alt={tour?.ten_tour || "Tour du lịch"}
          fallbackText="Chưa có ảnh tour"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-4 top-4">
          <BadgeStatus status={tour?.trang_thai} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex-1">
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-950">
            <Link to={`/tours/${tour?.ma_tour}`}>{tour?.ten_tour || "Tour du lịch"}</Link>
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-500">
            {tour?.mo_ta || tour?.dia_diem_chinh || "Hành trình du lịch trong nước."}
          </p>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm text-slate-600">
            <span className="flex min-w-0 items-center gap-2 whitespace-nowrap">
              <MapPin size={16} className="shrink-0 text-primary-600" />
              TP. Hồ Chí Minh
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <CalendarDays size={16} className="shrink-0 text-primary-600" />
              {tour?.so_ngay || 0} ngày / {tour?.so_dem || 0} đêm
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">Giá từ</p>
            <p className="text-base font-bold text-primary-700">{price ? formatCurrency(price) : "Liên hệ"}</p>
          </div>
          <Link to={`/tours/${tour?.ma_tour}`} className="btn-primary px-4 py-2.5">
            Chi tiết
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
