const FALLBACK_IMAGE = "/images/no-image.svg";
const BACKEND_ORIGIN = import.meta.env.VITE_BACKEND_ORIGIN || "http://localhost:5000";

export function getImageUrl(image, folder = "tours") {
  if (!image) return FALLBACK_IMAGE;

  const value = String(image).trim();
  if (!value) return FALLBACK_IMAGE;

  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/uploads/")) return `${BACKEND_ORIGIN}${value}`;
  if (value.startsWith("/")) return value;
  if (value.startsWith("data:") || value.startsWith("blob:")) return value;

  const safeFolder = String(folder || "tours").replace(/^\/+|\/+$/g, "");
  const safeFile = value.replace(/^\/+/, "");

  return `/images/${safeFolder}/${safeFile}`;
}

export function handleImageError(event) {
  if (!event?.currentTarget) return;

  event.currentTarget.onerror = null;
  event.currentTarget.src = FALLBACK_IMAGE;
}

export { FALLBACK_IMAGE };
