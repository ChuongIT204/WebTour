import axiosClient from "./axiosClient";

export const adminDashboardApi = {
  getOverview(params) {
    return axiosClient.get("/admin/dashboard/overview", { params });
  },
  getRevenue(params) {
    return axiosClient.get("/admin/dashboard/revenue", { params });
  },
  getBookings(params) {
    return axiosClient.get("/admin/dashboard/bookings", { params });
  },
  getUpcomingSchedules(params) {
    return axiosClient.get("/admin/dashboard/upcoming-schedules", { params });
  },
  getTopTours(params) {
    return axiosClient.get("/admin/dashboard/top-tours", { params });
  },
  getPendingActions() {
    return axiosClient.get("/admin/dashboard/pending-actions");
  },
};
