import { X } from "lucide-react";
import Button from "./Button";

export default function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Xác nhận",
  cancelText = "Đóng",
  onCancel,
  onConfirm,
  children,
  loading = false,
  confirmVariant = "primary",
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <h2 className="text-xl font-bold text-text-primary">{title}</h2>
          <button type="button" onClick={onCancel} className="rounded-full p-2 text-text-secondary transition-colors hover:bg-slate-100 hover:text-text-primary">
            <X size={20} />
          </button>
        </div>
        <div className="space-y-4 px-6 py-6">
          {description && <p className="text-base text-text-secondary">{description}</p>}
          {children}
        </div>
        <div className="flex justify-end gap-3 border-t border-border bg-slate-50 px-6 py-5">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} disabled={loading}>
            {loading ? "Đang xử lý..." : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
