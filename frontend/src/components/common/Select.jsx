import { forwardRef } from "react";

const Select = forwardRef(({ className = "", options, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={[
        "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm leading-5 text-text-primary outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50",
        className,
      ].join(" ")}
      {...props}
    >
      {options ? options.map((opt, i) => (
        <option key={i} value={opt.value}>
          {opt.label}
        </option>
      )) : children}
    </select>
  );
});

Select.displayName = "Select";
export default Select;
