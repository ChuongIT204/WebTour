import axiosClient from "./axiosClient";

export const paymentApi = {
  createPayment(payload) {
    return axiosClient.post("/payments", payload);
  },
  getPaymentsByBooking(maDatTour) {
    return axiosClient.get(`/payments/booking/${maDatTour}`);
  },
  getPaymentSummary(maDatTour) {
    return axiosClient.get(`/payments/booking/${maDatTour}/summary`);
  },
};
