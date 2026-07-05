import { ArrowLeft, CheckCircle2, ChevronRight, Info, Save, ShieldCheck, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { bookingApi } from "../../api/bookingApi";
import { tourApi } from "../../api/tourApi";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Textarea from "../../components/common/Textarea";
import SafeImage from "../../components/common/SafeImage";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage, getPayload } from "../../utils/apiResponse";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { getImageUrl } from "../../utils/imageHelper";

const PASSENGER_TYPES = {
  ADULT: "Người lớn",
  CHILD: "Trẻ em",
};

const GENDER_OPTIONS = ["Nam", "Nữ", "Khác"];
const AGE_ERROR_MESSAGES = {
  child: "Hành khách loại Trẻ em phải dưới 12 tuổi tính đến ngày khởi hành.",
  adult: "Hành khách loại Người lớn phải từ 12 tuổi trở lên tính đến ngày khởi hành.",
};

function createPassenger(index, type, existing = {}) {
  return {
    ho_ten: existing.ho_ten || "",
    ngay_sinh: existing.ngay_sinh || "",
    gioi_tinh: existing.gioi_tinh || "Nam",
    loai_khach: type,
    so_giay_to: existing.so_giay_to || "",
    ghi_chu: existing.ghi_chu || "",
  };
}

function buildPassengers(adults, children, currentPassengers) {
  const adultsList = currentPassengers.filter((item) => item.loai_khach === PASSENGER_TYPES.ADULT);
  const childrenList = currentPassengers.filter((item) => item.loai_khach === PASSENGER_TYPES.CHILD);

  return [
    ...Array.from({ length: adults }, (_, index) => createPassenger(index, PASSENGER_TYPES.ADULT, adultsList[index])),
    ...Array.from({ length: children }, (_, index) => createPassenger(index, PASSENGER_TYPES.CHILD, childrenList[index])),
  ];
}

function toDateInputValue(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function calculateAgeAtDate(birthDateValue, referenceDateValue) {
  const birthDate = new Date(birthDateValue);
  const referenceDate = new Date(referenceDateValue);

  if (Number.isNaN(birthDate.getTime()) || Number.isNaN(referenceDate.getTime())) return null;

  let age = referenceDate.getFullYear() - birthDate.getFullYear();
  const hasBirthdayPassed =
    referenceDate.getMonth() > birthDate.getMonth() ||
    (referenceDate.getMonth() === birthDate.getMonth() && referenceDate.getDate() >= birthDate.getDate());

  if (!hasBirthdayPassed) age -= 1;

  return age;
}

function addYears(dateValue, years) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  date.setFullYear(date.getFullYear() + years);
  return date;
}

function subtractYears(dateValue, years) {
  return addYears(dateValue, -years);
}

function addDays(dateValue, days) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date;
}

function getPassengerAgeError(passenger, departureDate) {
  if (!passenger?.ngay_sinh || !departureDate) return "";

  const age = calculateAgeAtDate(passenger.ngay_sinh, departureDate);

  if (age === null || age < 0) return "Ngày sinh hành khách không hợp lệ.";
  if (passenger.loai_khach === PASSENGER_TYPES.CHILD && age >= 12) return AGE_ERROR_MESSAGES.child;
  if (passenger.loai_khach === PASSENGER_TYPES.ADULT && age < 12) return AGE_ERROR_MESSAGES.adult;

  return "";
}

function getBirthDateLimits(passengerType, departureDate) {
  if (!departureDate) return {};

  if (passengerType === PASSENGER_TYPES.CHILD) {
    const oldestChildDate = addDays(subtractYears(departureDate, 12), 1);
    return {
      min: toDateInputValue(oldestChildDate),
      max: toDateInputValue(departureDate),
    };
  }

  return {
    max: toDateInputValue(subtractYears(departureDate, 12)),
  };
}

export default function BookingCreatePage() {
  const { maLich } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [schedule, setSchedule] = useState(null);
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    so_nguoi_lon: 1,
    so_tre_em: 0,
    phu_thu: 0,
    yeu_cau_phong_don: false,
    ten_lien_he: user?.ho_ten || "",
    email_lien_he: user?.email || "",
    sdt_lien_he: user?.so_dien_thoai || "",
    ghi_chu: "",
    hanh_khach: [createPassenger(0, PASSENGER_TYPES.ADULT)],
  });

  useEffect(() => {
    let alive = true;

    async function loadData() {
      try {
        setLoading(true);
        const scheduleResponse = await tourApi.getScheduleDetail(maLich);
        const foundSchedule = getPayload(scheduleResponse);
        const tourId = foundSchedule?.ma_tour || sessionStorage.getItem("booking_tour_id");
        const tourResponse = tourId ? await tourApi.getTourDetail(tourId) : null;
        const foundTour = tourResponse ? getPayload(tourResponse) : null;

        if (alive) {
          setSchedule(foundSchedule || { ma_lich: Number(maLich) });
          if (foundTour) setTour(foundTour);
        }
      } catch (err) {
        if (alive) {
          setError(getErrorMessage(err, "Không thể tải lịch khởi hành."));
          setSchedule({ ma_lich: Number(maLich) });
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadData();

    return () => {
      alive = false;
    };
  }, [maLich]);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      hanh_khach: buildPassengers(Number(prev.so_nguoi_lon) || 0, Number(prev.so_tre_em) || 0, prev.hanh_khach),
    }));
  }, [form.so_nguoi_lon, form.so_tre_em]);

  const adultPrice = Number(schedule?.gia_nguoi_lon_ap_dung || schedule?.gia_nguoi_lon || 0);
  const childPrice = Number(schedule?.gia_tre_em_ap_dung || schedule?.gia_tre_em || 0);
  const singleRoomSurcharge = Number(schedule?.phu_thu_phong_don_ap_dung || schedule?.phu_thu_phong_don || 0);
  const selectedSingleRoomSurcharge = form.yeu_cau_phong_don ? singleRoomSurcharge : 0;
  const departureDate = schedule?.ngay_khoi_hanh;

  const totalEstimate = useMemo(() => {
    return Number(form.so_nguoi_lon) * adultPrice + Number(form.so_tre_em) * childPrice + selectedSingleRoomSurcharge;
  }, [form.so_nguoi_lon, form.so_tre_em, adultPrice, childPrice, selectedSingleRoomSurcharge]);

  const passengerAgeErrors = useMemo(() => {
    return form.hanh_khach.map((passenger) => getPassengerAgeError(passenger, departureDate));
  }, [form.hanh_khach, departureDate]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function updatePassenger(index, name, value) {
    setForm((prev) => ({
      ...prev,
      hanh_khach: prev.hanh_khach.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      ),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const adults = Number(form.so_nguoi_lon) || 0;
    const children = Number(form.so_tre_em) || 0;

    if (adults + children <= 0) {
      setError("Vui lòng chọn ít nhất 1 hành khách.");
      return;
    }

    if (!maLich || !Number(maLich)) {
      setError("Không tìm thấy lịch khởi hành hợp lệ để đặt tour.");
      return;
    }

    if (!form.ten_lien_he || !form.email_lien_he || !form.sdt_lien_he) {
      setError("Vui lòng nhập đầy đủ thông tin liên hệ.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (form.hanh_khach.length !== adults + children) {
      setError("Số lượng hành khách chưa khớp với số người lớn và trẻ em.");
      return;
    }

    if (form.hanh_khach.some((item) => !item.ho_ten)) {
      setError("Vui lòng nhập họ tên cho tất cả hành khách.");
      return;
    }

    if (form.hanh_khach.some((item) => !item.ngay_sinh)) {
      setError("Vui lòng nhập ngày sinh cho tất cả hành khách.");
      return;
    }

    if (form.hanh_khach.some((item) => !GENDER_OPTIONS.includes(item.gioi_tinh) || !Object.values(PASSENGER_TYPES).includes(item.loai_khach))) {
      setError("Thông tin giới tính hoặc loại khách chưa hợp lệ.");
      return;
    }

    const firstAgeError = passengerAgeErrors.find(Boolean);
    if (firstAgeError) {
      setError(firstAgeError);
      return;
    }

    try {
      setSubmitting(true);
      const response = await bookingApi.createBooking({
        ma_lich: Number(maLich),
        so_nguoi_lon: adults,
        so_tre_em: children,
        phu_thu: selectedSingleRoomSurcharge,
        yeu_cau_phong_don: Boolean(form.yeu_cau_phong_don),
        ten_lien_he: form.ten_lien_he,
        email_lien_he: form.email_lien_he,
        sdt_lien_he: form.sdt_lien_he,
        ghi_chu: form.ghi_chu,
        hanh_khach: form.hanh_khach,
      });
      const created = getPayload(response);
      const bookingId = created?.ma_dat_tour;

      setMessage("Đặt tour thành công.");
      navigate(bookingId ? `/payment/${bookingId}` : "/my-bookings", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Đặt tour thất bại. Vui lòng thử lại."));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="py-10">
      <LoadingSpinner label="Đang tải thông tin chuyến đi..." />
    </div>
  );

  if (!maLich) {
    return (
      <div className="py-10">
        <EmptyState title="Thiếu lịch khởi hành" description="Không tìm thấy mã lịch để tạo booking." />
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header & Stepper */}
      <div className="bg-white border-b border-border shadow-sm mb-8">
        <div className="page-container py-6">
          <Link to={tour ? `/tours/${tour.ma_tour}` : "/tours"} className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary hover:text-primary-700 transition-colors mb-6">
            <ArrowLeft size={16} />
            Trở lại chi tiết tour
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-2xl font-black text-text-primary tracking-tight">Đặt Tour</h1>
            
            {/* Stepper */}
            <div className="flex items-center">
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-sm shadow-md">1</div>
                <span className="text-xs font-bold text-primary-700 mt-2">Nhập thông tin</span>
              </div>
              <div className="w-12 sm:w-20 h-1 bg-slate-200 mx-2 -mt-4 rounded-full"></div>
              <div className="flex flex-col items-center opacity-50">
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-sm">2</div>
                <span className="text-xs font-bold text-slate-500 mt-2">Thanh toán</span>
              </div>
              <div className="w-12 sm:w-20 h-1 bg-slate-200 mx-2 -mt-4 rounded-full"></div>
              <div className="flex flex-col items-center opacity-50">
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-sm">3</div>
                <span className="text-xs font-bold text-slate-500 mt-2">Hoàn tất</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="page-container">
        {(error || message) && (
          <div className={`mb-6 rounded-xl border px-4 py-3 flex items-start gap-3 shadow-sm ${
            error ? "border-error/20 bg-error/5 text-error" : "border-success/20 bg-success/5 text-success"
          }`}>
            <Info size={20} className="shrink-0 mt-0.5" />
            <p className="text-sm font-medium leading-relaxed">{error || message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
          {/* Left Column - Forms */}
          <div className="space-y-8">
            
            {/* 1. Contact Info */}
            <section className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <User size={20} />
                </div>
                <h2 className="text-xl font-bold text-text-primary">Thông tin liên hệ</h2>
              </div>
              
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Họ tên người liên hệ <span className="text-error">*</span></label>
                  <Input
                    placeholder="VD: Nguyễn Văn A"
                    value={form.ten_lien_he}
                    onChange={(e) => updateField("ten_lien_he", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Email <span className="text-error">*</span></label>
                  <Input
                    type="email"
                    placeholder="VD: email@example.com"
                    value={form.email_lien_he}
                    onChange={(e) => updateField("email_lien_he", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Số điện thoại <span className="text-error">*</span></label>
                  <Input
                    placeholder="VD: 0909123456"
                    value={form.sdt_lien_he}
                    onChange={(e) => updateField("sdt_lien_he", e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Ghi chú (Tùy chọn)</label>
                  <Textarea
                    placeholder="Yêu cầu đặc biệt về bữa ăn, phòng khách sạn..."
                    value={form.ghi_chu}
                    onChange={(e) => updateField("ghi_chu", e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            </section>

            {/* 2. Passengers Count */}
            <section className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
              <h2 className="text-xl font-bold text-text-primary mb-6">Số lượng hành khách</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Người lớn (&gt; 12 tuổi)</label>
                  <Input
                    type="number"
                    min="1"
                    value={form.so_nguoi_lon}
                    onChange={(e) => updateField("so_nguoi_lon", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-slate-700 mb-1.5">Trẻ em (Dưới 12 tuổi)</label>
                  <Input
                    type="number"
                    min="0"
                    value={form.so_tre_em}
                    onChange={(e) => updateField("so_tre_em", e.target.value)}
                  />
                </div>
              </div>

              <label className={`mt-4 flex items-start gap-3 rounded-lg border px-4 py-3 ${singleRoomSurcharge > 0 ? "border-primary-100 bg-primary-50/50" : "border-slate-200 bg-slate-50"}`}>
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-600"
                  checked={Boolean(form.yeu_cau_phong_don)}
                  disabled={singleRoomSurcharge <= 0}
                  onChange={(e) => updateField("yeu_cau_phong_don", e.target.checked)}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-text-primary">Yêu cầu phòng đơn</span>
                  <span className="mt-1 block text-sm text-text-secondary">
                    {singleRoomSurcharge > 0
                      ? `Phụ thu ${formatCurrency(singleRoomSurcharge)} cho booking này.`
                      : "Lịch khởi hành này không áp dụng phụ thu phòng đơn."}
                  </span>
                </span>
              </label>
            </section>

            {/* 3. Passengers Details */}
            <section className="bg-white rounded-lg border border-border p-4 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-6">
                <h2 className="text-xl font-bold text-text-primary">Thông tin hành khách</h2>
                <span className="inline-flex px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm font-semibold">
                  Tổng {form.hanh_khach.length} khách
                </span>
              </div>
              
              <div className="space-y-6">
                {form.hanh_khach.map((passenger, index) => {
                  const ageError = passengerAgeErrors[index];
                  const birthDateLimits = getBirthDateLimits(passenger.loai_khach, departureDate);

                  return (
                    <div key={`${passenger.loai_khach}-${index}`} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <h3 className="font-bold text-text-primary mb-4 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs">
                          {index + 1}
                        </span>
                        Hành khách {index + 1} <span className="text-text-secondary font-normal text-sm">({passenger.loai_khach})</span>
                      </h3>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="sm:col-span-2 lg:col-span-1">
                          <label className="block text-[13px] font-semibold text-slate-600 mb-1">Họ tên <span className="text-error">*</span></label>
                          <Input
                            placeholder="Họ và tên"
                            value={passenger.ho_ten}
                            onChange={(e) => updatePassenger(index, "ho_ten", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-600 mb-1">Ngày sinh</label>
                          <Input
                            type="date"
                            value={passenger.ngay_sinh}
                            min={birthDateLimits.min}
                            max={birthDateLimits.max}
                            onChange={(e) => updatePassenger(index, "ngay_sinh", e.target.value)}
                            aria-invalid={Boolean(ageError)}
                            required
                          />
                          {ageError && (
                            <p className="mt-1.5 text-[12px] font-semibold leading-5 text-error">
                              {ageError}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-600 mb-1">Giới tính</label>
                          <Select
                            options={GENDER_OPTIONS.map((gender) => ({ value: gender, label: gender }))}
                            value={passenger.gioi_tinh}
                            onChange={(e) => updatePassenger(index, "gioi_tinh", e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[13px] font-semibold text-slate-600 mb-1">Số giấy tờ</label>
                          <Input
                            placeholder="CCCD/Hộ chiếu nếu có"
                            value={passenger.so_giay_to}
                            onChange={(e) => updatePassenger(index, "so_giay_to", e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2 lg:col-span-4">
                          <label className="block text-[13px] font-semibold text-slate-600 mb-1">Ghi chú hành khách</label>
                          <Input
                            placeholder="Ví dụ: ăn chay, dị ứng, yêu cầu hỗ trợ..."
                            value={passenger.ghi_chu}
                            onChange={(e) => updatePassenger(index, "ghi_chu", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column - Summary & CTA */}
          <aside className="lg:sticky lg:top-28 space-y-6">
            <div className="bg-white rounded-lg border border-border shadow-xl overflow-hidden">
              {/* Tour Summary */}
              {tour && (
                <div>
                  <SafeImage 
                    src={getImageUrl(tour.hinh_dai_dien, "tours")}
                    className="w-full h-48 object-cover"
                    alt={tour.ten_tour}
                  />
                  <div className="p-4 border-b border-border">
                    <h3 className="font-bold text-lg text-text-primary line-clamp-2 leading-tight mb-3">
                      {tour.ten_tour}
                    </h3>
                    {schedule?.ngay_khoi_hanh && (
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-[14px] text-text-secondary">
                        <p><strong>Khởi hành:</strong> {formatDate(schedule.ngay_khoi_hanh)}</p>
                        <p><strong>Thời gian:</strong> {tour.so_ngay}N{tour.so_dem}Đ</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Price Breakdown */}
              <div className="p-4 bg-slate-50 space-y-4">
                <h4 className="font-bold text-text-primary mb-2">Chi tiết giá</h4>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Người lớn x {form.so_nguoi_lon}</span>
                  <span className="font-semibold text-text-primary">{formatCurrency(adultPrice * Number(form.so_nguoi_lon))}</span>
                </div>
                {Number(form.so_tre_em) > 0 && (
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Trẻ em x {form.so_tre_em}</span>
                    <span className="font-semibold text-text-primary">{formatCurrency(childPrice * Number(form.so_tre_em))}</span>
                  </div>
                )}
                {selectedSingleRoomSurcharge > 0 && (
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Phụ thu phòng đơn</span>
                    <span className="font-semibold text-text-primary">{formatCurrency(selectedSingleRoomSurcharge)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-slate-600 pt-4 border-t border-slate-200">
                  <span className="font-bold text-text-primary">Tổng cộng</span>
                  <span className="text-2xl font-black text-primary-700">{formatCurrency(totalEstimate)}</span>
                </div>
              </div>

              {/* Action */}
              <div className="p-4 bg-white border-t border-border">
                <div className="flex items-center gap-2 text-sm text-success font-medium mb-4 bg-success/10 px-3 py-2 rounded-lg">
                  <ShieldCheck size={18} />
                  Thông tin được bảo mật an toàn
                </div>
                <Button 
                  type="submit" 
                  variant="primary" 
                  size="lg" 
                  className="w-full text-[16px] shadow-primary-600/20 shadow-lg hover:-translate-y-0.5 transition-all"
                  disabled={submitting}
                >
                  {submitting ? "Đang xử lý..." : "Tiếp tục thanh toán"}
                </Button>
              </div>
            </div>
            
            <div className="text-center text-sm text-slate-500 space-y-1">
              <p>Bằng việc nhấn Tiếp tục thanh toán, bạn đồng ý với</p>
              <Link to="/terms" className="text-primary-600 font-semibold hover:underline">Điều khoản & Chính sách</Link> của chúng tôi.
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
