import { ImageOff } from "lucide-react";
import { useState } from "react";

export default function SafeImage({ src, alt, className = "", fallbackText = "Chưa có ảnh" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={["flex items-center justify-center bg-slate-100 text-slate-400", className].join(" ")}>
        <div className="flex flex-col items-center gap-2 text-center">
          <ImageOff size={32} />
          <span className="text-sm font-semibold">{fallbackText}</span>
        </div>
      </div>
    );
  }

  return <img src={src} alt={alt} onError={() => setFailed(true)} className={className} />;
}
