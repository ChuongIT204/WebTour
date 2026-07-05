export default function PagePlaceholder({ title, description }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-600">
        Giai đoạn 1
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-5 text-slate-600">
        {description ||
          "Trang đã được khai báo route và layout. Nội dung nghiệp vụ chi tiết sẽ được triển khai ở các giai đoạn tiếp theo."}
      </p>
    </section>
  );
}
