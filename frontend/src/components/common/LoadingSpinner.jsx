export default function LoadingSpinner({ label = "Đang tải dữ liệu..." }) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-4 text-text-secondary shadow-sm">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
      <span className="text-sm font-medium whitespace-nowrap">{label}</span>
    </div>
  );
}
