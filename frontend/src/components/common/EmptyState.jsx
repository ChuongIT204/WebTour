import { Search } from "lucide-react";

export default function EmptyState({ title = "Chưa có dữ liệu", description, action, icon: Icon = Search }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-6 text-center shadow-sm">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-600 shadow-sm mb-5">
        <Icon size={32} strokeWidth={1.5} />
      </div>
      <h3 className="text-xl font-bold text-text-primary">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-text-secondary leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
