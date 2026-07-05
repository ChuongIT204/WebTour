export default function Button({
  as: Component = "button",
  variant = "primary",
  size = "md",
  className = "",
  children,
  type,
  ...props
}) {
  const variants = {
    primary: "bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-600 shadow-sm",
    secondary: "bg-primary-100 text-primary-700 hover:bg-primary-200 focus:ring-primary-500",
    accent: "bg-orange-500 text-white hover:bg-orange-600 focus:ring-orange-500 shadow-sm",
    outline: "border-2 border-primary-600 bg-transparent text-primary-600 hover:bg-primary-50 focus:ring-primary-600",
    ghost: "bg-transparent text-text-secondary hover:bg-slate-100 hover:text-text-primary focus:ring-slate-300 shadow-none",
    danger: "bg-danger text-white hover:bg-red-600 focus:ring-danger shadow-sm",
  };
  
  const sizes = {
    sm: "px-3 py-1.5 text-[13px]",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-base",
  };

  return (
    <Component
      type={Component === "button" ? type || "button" : type}
      className={[
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold leading-none transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 whitespace-nowrap shrink-0",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </Component>
  );
}
