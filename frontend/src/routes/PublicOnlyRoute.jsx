import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function PublicOnlyRoute() {
  const { isAuthenticated, getHomePathByRole } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={getHomePathByRole()} replace />;
  }

  return <Outlet />;
}
