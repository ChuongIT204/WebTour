const statusClasses = {
  // TOUR & USER
  "Đang hoạt động": "bg-success/10 text-success border-success/20",
  "Hoạt động": "bg-success/10 text-success border-success/20",
  "Tạm ngưng": "bg-slate-100 text-text-secondary border-slate-200",
  "Ngừng bán": "bg-danger/10 text-danger border-danger/20",
  "Bị khóa": "bg-danger/10 text-danger border-danger/20",

  // LICHTOUR
  "Còn chỗ": "bg-success/10 text-success border-success/20",
  "Hết chỗ": "bg-danger/10 text-danger border-danger/20",
  "Đã khởi hành": "bg-primary-50 text-primary-600 border-primary-200",
  "Đã kết thúc": "bg-purple/10 text-purple border-purple/20",

  // DATTOUR
  "Chờ thanh toán": "bg-accent-yellow/10 text-accent-yellow border-accent-yellow/20",
  "Chờ xác nhận thanh toán": "bg-accent-orange/10 text-accent-orange border-accent-orange/20",
  "Đã đặt cọc": "bg-primary-50 text-primary-600 border-primary-200",
  "Đã xác nhận": "bg-success/10 text-success border-success/20",
  "Đã hủy": "bg-danger/10 text-danger border-danger/20",
  "Đã hoàn thành": "bg-purple/10 text-purple border-purple/20",

  // THANHTOAN
  "Chờ xác nhận": "bg-accent-orange/10 text-accent-orange border-accent-orange/20",
  "Từ chối": "bg-danger/10 text-danger border-danger/20",

  // YEUCAUTOURDOAN
  "Chờ tư vấn": "bg-accent-yellow/10 text-accent-yellow border-accent-yellow/20",
  "Đang xử lý": "bg-primary-50 text-primary-600 border-primary-200",
  "Đã báo giá": "bg-purple/10 text-purple border-purple/20",
  "Đã tạo tour": "bg-success/10 text-success border-success/20",
};

export default function BadgeStatus({ status, className = "" }) {
  const colorClass = statusClasses[status] || "bg-slate-100 text-text-secondary border-slate-200";

  return (
    <span
      className={[
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-none",
        colorClass,
        className,
      ].join(" ")}
    >
      {status || "Không rõ"}
    </span>
  );
}
