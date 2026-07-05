import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-soft">
      <p className="text-sm font-semibold uppercase text-primary-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-slate-500">Đường dẫn bạn truy cập không tồn tại.</p>
      <Link to="/" className="btn-primary mt-5">
        Về trang chủ
      </Link>
    </section>
  );
}
