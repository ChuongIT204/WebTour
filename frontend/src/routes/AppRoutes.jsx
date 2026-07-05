import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import ClientLayout from "../layouts/ClientLayout";
import AdminBookingsPage from "../pages/admin/AdminBookingsPage";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminMasterDataPage from "../pages/admin/AdminMasterDataPage";
import AdminPaymentsPage from "../pages/admin/AdminPaymentsPage";
import AdminSchedulesPage from "../pages/admin/AdminSchedulesPage";
import AdminTourRequestsPage from "../pages/admin/AdminTourRequestsPage";
import AdminToursPage from "../pages/admin/AdminToursPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import BookingCreatePage from "../pages/client/BookingCreatePage";
import HomePage from "../pages/client/HomePage";
import LoginPage from "../pages/client/LoginPage";
import MyBookingDetailPage from "../pages/client/MyBookingDetailPage";
import MyBookingsPage from "../pages/client/MyBookingsPage";
import MyTourRequestDetailPage from "../pages/client/MyTourRequestDetailPage";
import MyTourRequestsPage from "../pages/client/MyTourRequestsPage";
import NotFoundPage from "../pages/client/NotFoundPage";
import PaymentPage from "../pages/client/PaymentPage";
import RegisterPage from "../pages/client/RegisterPage";
import TourDetailPage from "../pages/client/TourDetailPage";
import TourListPage from "../pages/client/TourListPage";
import TourRequestCreatePage from "../pages/client/TourRequestCreatePage";
import AdminRoute from "./AdminRoute";
import AuthenticatedRoute from "./AuthenticatedRoute";
import ProtectedRoute from "./ProtectedRoute";
import PublicOnlyRoute from "./PublicOnlyRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<ClientLayout />}>
        <Route index element={<HomePage />} />
        <Route path="tours" element={<TourListPage />} />
        <Route path="tours/:id" element={<TourDetailPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="booking/:maLich" element={<BookingCreatePage />} />
          <Route path="my-bookings" element={<MyBookingsPage />} />
          <Route path="my-bookings/:id" element={<MyBookingDetailPage />} />
          <Route path="payment/:maDatTour" element={<PaymentPage />} />
        </Route>

        <Route element={<AuthenticatedRoute />}>
          <Route path="tour-requests" element={<TourRequestCreatePage />} />
          <Route path="my-tour-requests" element={<MyTourRequestsPage />} />
          <Route path="my-tour-requests/:id" element={<MyTourRequestDetailPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="tours" element={<AdminToursPage />} />
          <Route path="tours/create" element={<AdminToursPage />} />
          <Route path="tours/:id/edit" element={<AdminToursPage />} />
          <Route path="schedules" element={<AdminSchedulesPage />} />
          <Route path="schedules/create" element={<AdminSchedulesPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="bookings/:id" element={<AdminBookingsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="tour-requests" element={<AdminTourRequestsPage />} />
          <Route path="tour-requests/:id" element={<AdminTourRequestsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:id" element={<AdminUsersPage />} />
          <Route path="master-data" element={<AdminMasterDataPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
