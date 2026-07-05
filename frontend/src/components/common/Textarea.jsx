import { forwardRef } from "react";

const Textarea = forwardRef(({ className = "", ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={[
        "w-full min-h-[96px] rounded-lg border border-border bg-white px-3 py-2 text-sm leading-5 text-text-primary outline-none transition-all placeholder:text-text-secondary/60 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50 resize-y",
        className,
      ].join(" ")}
      {...props}
    />
  );
});

Textarea.displayName = "Textarea";
export default Textarea;
