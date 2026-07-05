import axiosClient from "./axiosClient";

export const adminBookingApi = {
  getBookings(params) {
    return axiosClient.get("/admin/bookings", { params });
  },
  getBookingDetail(id) {
    return axiosClient.get(`/admin/bookings/${id}`);
  },
  getBookingsBySchedule(maLich) {
    return axiosClient.get(`/admin/bookings/schedule/${maLich}`);
  },
  updateBookingStatus(id, payload) {
    return axiosClient.patch(`/admin/bookings/${id}/status`, payload);
  },
  cancelBooking(id, payload) {
    return axiosClient.patch(`/admin/bookings/${id}/cancel`, payload);
  },
};
