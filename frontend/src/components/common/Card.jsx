export default function Card({ className = "", children, ...props }) {
  return (
    <div 
      className={["rounded-lg border border-border bg-card shadow-soft overflow-hidden", className].join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
