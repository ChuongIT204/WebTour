import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Info,
  Landmark,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { paymentApi } from "../../api/paymentApi";
import BadgeStatus from "../../components/common/BadgeStatus";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Select from "../../components/common/Select";
import { getErrorMessage, getItems, getPayload } from "../../utils/apiResponse";
import { BOOKING_STATUS, PAYMENT_METHODS, PAYMENT_TYPES } from "../../utils/constants";
import { formatCurrency, formatDateTime } from "../../utils/formatters";

const BANK_TRANSFER_METHOD = "Chuyển khoản";
const COMPANY_PAYMENT_METHOD = "Thanh toán tại công ty";
const PAYMENT_METHOD_OPTIONS = PAYMENT_METHODS;

const BANK_ACCOUNT = {
  bankName: "Ngân hàng demo",
  accountNumber: "0123456789",
  accountName: "CONG TY DU LICH WEBTOUR",
};

export default function PaymentPage() {
  const { maDatTour } = useParams();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    phuong_thuc: PAYMENT_METHOD_OPTIONS[0] || BANK_TRANSFER_METHOD,
    loai_thanh_toan: PAYMENT_TYPES[0],
    so_tien: "",
    ma_giao_dich: "",
    ghi_chu: "",
  });

  async function loadPayments() {
    const [paymentResponse, summaryResponse] = await Promise.all([
      paymentApi.getPaymentsByBooking(maDatTour),
      paymentApi.getPaymentSummary(maDatTour),
    ]);

    setPayments(getItems(paymentResponse));
    setSummary(getPayload(summaryResponse));
  }

  useEffect(() => {
    let alive = true;

    async function run() {
      try {
        setLoading(true);
        await loadPayments();
      } catch (err) {
        if (alive) setError(getErrorMessage(err, "Không thể tải thông tin thanh toán."));
      } finally {
        if (alive) setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [maDatTour]);

  const remainingAmount = Number(summary?.so_tien_con_lai || 0);
  const transferContent = `Thanh toan booking ${summary?.ma_booking || maDatTour}`;

  const availablePaymentTypes = useMemo(() => {
    if (!summary) return PAYMENT_TYPES;
    if (Number(summary.so_tien_da_xac_nhan) > 0) return [PAYMENT_TYPES[2]];
    if (Number(summary.so_ngay_truoc_khoi_hanh) < 20) return [PAYMENT_TYPES[1]];
    return [PAYMENT_TYPES[0], PAYMENT_TYPES[1]];
  }, [summary]);

  const recommendedAmount = useMemo(() => {
    if (!summary) return 0;
    if (form.loai_thanh_toan === PAYMENT_TYPES[0]) {
      return Math.min(Number(summary.tien_coc_toi_thieu || 0), remainingAmount);
    }
    return remainingAmount;
  }, [form.loai_thanh_toan, remainingAmount, summary]);

  useEffect(() => {
    if (!availablePaymentTypes.includes(form.loai_thanh_toan)) {
      setForm((current) => ({
        ...current,
        loai_thanh_toan: availablePaymentTypes[0],
        so_tien: "",
      }));
    }
  }, [availablePaymentTypes, form.loai_thanh_toan]);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const amount = Number(form.so_tien);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Vui lòng nhập số tiền thanh toán hợp lệ.");
      return;
    }

    if (!PAYMENT_METHOD_OPTIONS.includes(form.phuong_thuc)) {
      setError("Vui lòng chọn phương thức thanh toán hợp lệ.");
      return;
    }

    try {
      setSubmitting(true);
      await paymentApi.createPayment({
        ma_dat_tour: Number(maDatTour),
        phuong_thuc: form.phuong_thuc,
        loai_thanh_toan: form.loai_thanh_toan,
        so_tien: amount,
        noi_dung_chuyen_khoan:
          form.phuong_thuc === BANK_TRANSFER_METHOD ? transferContent : null,
        ma_giao_dich:
          form.phuong_thuc === BANK_TRANSFER_METHOD
            ? form.ma_giao_dich.trim() || null
            : null,
        ghi_chu: form.ghi_chu.trim() || null,
      });

      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Không thể gửi thông tin thanh toán."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Đang tải thông tin thanh toán..." />;
  }

  if (!maDatTour) {
    return <EmptyState title="Thiếu mã booking" description="Không tìm thấy booking cần thanh toán." />;
  }

  if ([BOOKING_STATUS.CANCELLED, BOOKING_STATUS.COMPLETED].includes(summary?.trang_thai_booking)) {
    return <Navigate to={`/my-bookings/${maDatTour}`} replace />;
  }

  return (
    <div className="pb-16">
      <div className="border-b border-border bg-white shadow-sm">
        <div className="page-container py-5">
          <Link
            to={`/my-bookings/${maDatTour}`}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-text-secondary transition-colors hover:text-primary-700"
          >
            <ArrowLeft size={16} />
            Trở lại chi tiết booking
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black text-text-primary">Thanh toán booking</h1>
              <p className="mt-1 text-sm text-text-secondary">
                Mã booking: <strong className="text-primary-700">#{maDatTour}</strong>
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-success">
              <ShieldCheck size={18} />
              Chờ admin xác nhận
            </div>
          </div>
        </div>
      </div>

      <div className="page-container pt-6">
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-error">
            <Info size={19} className="mt-0.5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-success/20 bg-success/10 px-4 py-3 text-success">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="text-sm font-medium">{message}</p>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <form onSubmit={handleSubmit} className="overflow-hidden rounded-lg border border-border bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-border bg-slate-50 px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                  <Landmark size={21} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-text-primary">Thông tin thanh toán</h2>
                  <p className="text-sm text-text-secondary">Chọn chuyển khoản hoặc thanh toán tại công ty, sau đó gửi để admin xác nhận.</p>
                </div>
              </div>

              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Phương thức</label>
                  <Select
                    options={PAYMENT_METHOD_OPTIONS.map((method) => ({ value: method, label: method }))}
                    value={form.phuong_thuc}
                    onChange={(event) => updateField("phuong_thuc", event.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Loại thanh toán</label>
                  <Select
                    options={availablePaymentTypes.map((type) => ({ value: type, label: type }))}
                    value={form.loai_thanh_toan}
                    onChange={(event) => updateField("loai_thanh_toan", event.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Số tiền (VNĐ)</label>
                  <Input
                    type="number"
                    min="1"
                    max={remainingAmount || undefined}
                    value={form.so_tien}
                    onChange={(event) => updateField("so_tien", event.target.value)}
                    placeholder={recommendedAmount ? String(recommendedAmount) : "Nhập số tiền"}
                  />
                  {recommendedAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => updateField("so_tien", String(recommendedAmount))}
                      className="mt-2 text-left text-[13px] font-semibold text-primary-700 hover:underline"
                    >
                      Điền mức đề xuất: {formatCurrency(recommendedAmount)}
                    </button>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Ghi chú</label>
                  <Input
                    value={form.ghi_chu}
                    onChange={(event) => updateField("ghi_chu", event.target.value)}
                    placeholder="Ghi chú thêm nếu có"
                  />
                </div>

                {form.phuong_thuc === BANK_TRANSFER_METHOD && (
                  <div className="sm:col-span-2 rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm leading-6 text-sky-900">
                    <p className="font-bold text-sky-950">Thông tin chuyển khoản demo</p>
                    <div className="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-2">
                      <p>Ngân hàng: <strong>{BANK_ACCOUNT.bankName}</strong></p>
                      <p>Số tài khoản: <strong>{BANK_ACCOUNT.accountNumber}</strong></p>
                      <p>Chủ tài khoản: <strong>{BANK_ACCOUNT.accountName}</strong></p>
                      <p>Nội dung: <strong>{transferContent}</strong></p>
                    </div>
                    <div className="mt-3">
                      <label className="mb-1.5 block font-semibold text-sky-950">Mã giao dịch nếu có</label>
                      <Input
                        value={form.ma_giao_dich}
                        onChange={(event) => updateField("ma_giao_dich", event.target.value)}
                        placeholder="Ví dụ: GD123456"
                      />
                    </div>
                  </div>
                )}

                {form.phuong_thuc === COMPANY_PAYMENT_METHOD && (
                  <div className="sm:col-span-2 rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                    Bạn có thể thanh toán trực tiếp tại công ty. Hệ thống sẽ ghi nhận yêu cầu và admin cập nhật trạng thái sau khi nhận tiền.
                  </div>
                )}

                <div className="sm:col-span-2 border-t border-slate-100 pt-4">
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={submitting || remainingAmount <= 0}
                  >
                    <CreditCard size={18} />
                    {submitting ? "Đang gửi thông tin..." : "Gửi thông tin thanh toán"}
                  </Button>
                </div>
              </div>
            </form>

            {payments.length > 0 && (
              <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-text-primary">Lịch sử thanh toán</h2>
                <div className="divide-y divide-slate-100">
                  {payments.map((payment) => (
                    <div key={payment.ma_thanh_toan} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div>
                        <p className="font-bold text-text-primary">{formatCurrency(payment.so_tien)}</p>
                        <p className="mt-0.5 text-sm text-text-secondary">
                          {payment.phuong_thuc} · {payment.loai_thanh_toan} · {formatDateTime(payment.ngay_thanh_toan)}
                        </p>
                      </div>
                      <BadgeStatus status={payment.trang_thai_thanh_toan} />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="rounded-lg border border-border bg-white shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-bold text-text-primary">Tóm tắt chi phí</h2>
              <button
                type="button"
                onClick={loadPayments}
                className="rounded-md p-1.5 text-primary-700 hover:bg-primary-50"
                title="Tải lại thông tin thanh toán"
              >
                <RefreshCw size={18} />
              </button>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between gap-3 text-text-secondary">
                <span>Tổng cộng</span>
                <strong className="text-text-primary">{formatCurrency(summary?.tong_tien)}</strong>
              </div>
              <div className="flex justify-between gap-3 text-text-secondary">
                <span>Đã thanh toán</span>
                <strong className="text-success">{formatCurrency(summary?.so_tien_da_xac_nhan)}</strong>
              </div>
              <div className="flex justify-between gap-3 text-text-secondary">
                <span>Đang xử lý</span>
                <strong className="text-amber-600">{formatCurrency(summary?.so_tien_cho_xac_nhan)}</strong>
              </div>
              <div className="flex items-end justify-between gap-3 border-t border-slate-200 pt-4">
                <span className="font-bold text-text-primary">Còn lại</span>
                <strong className="text-xl font-black text-error">{formatCurrency(remainingAmount)}</strong>
              </div>
            </div>
            {remainingAmount <= 0 && (
              <div className="flex items-center justify-center gap-2 border-t border-success/20 bg-success/10 p-4 font-bold text-success">
                <CheckCircle2 size={19} />
                Đã thanh toán đủ
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
