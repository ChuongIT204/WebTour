import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "./Button";

export default function Pagination({ page = 1, totalPages = 1, onPageChange }) {
  const safeTotal = Math.max(Number(totalPages) || 1, 1);
  const safePage = Math.min(Math.max(Number(page) || 1, 1), safeTotal);

  if (safeTotal <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-3">
      <Button
        variant="secondary"
        size="sm"
        className="!px-2.5 !py-2"
        disabled={safePage <= 1}
        onClick={() => onPageChange?.(safePage - 1)}
        aria-label="Trang trước"
      >
        <ChevronLeft size={18} />
      </Button>
      <span className="rounded-lg border border-border bg-white px-4 py-2 text-xs font-semibold text-text-primary shadow-sm whitespace-nowrap">
        Trang {safePage} / {safeTotal}
      </span>
      <Button
        variant="secondary"
        size="sm"
        className="!px-2.5 !py-2"
        disabled={safePage >= safeTotal}
        onClick={() => onPageChange?.(safePage + 1)}
        aria-label="Trang sau"
      >
        <ChevronRight size={18} />
      </Button>
    </div>
  );
}
