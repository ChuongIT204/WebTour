import axiosClient from "./axiosClient";

export const bookingApi = {
  createBooking(payload) {
    return axiosClient.post("/bookings", payload);
  },
  getMyBookings(params) {
    return axiosClient.get("/bookings/my", { params });
  },
  getMyBookingDetail(id) {
    return axiosClient.get(`/bookings/my/${id}`);
  },
  cancelBooking(id, payload) {
    return axiosClient.patch(`/bookings/${id}/cancel`, payload);
  },
};
