import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute() {
  const { hasSession, continueAsGuest } = useAuth();
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasSession) return;

    let active = true;
    continueAsGuest().catch(() => {
      if (active) setError("Không thể khởi tạo phiên khách vãng lai. Vui lòng tải lại trang.");
    });

    return () => {
      active = false;
    };
  }, [continueAsGuest, hasSession]);

  if (error) {
    return (
      <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-6 text-center text-sm font-medium text-error">
        {error}
      </div>
    );
  }

  if (!hasSession) return <LoadingSpinner label="Đang khởi tạo phiên khách..." />;

  return <Outlet />;
}
