import axiosClient from "./axiosClient";

export const adminPaymentApi = {
  getPayments(params) {
    return axiosClient.get("/admin/payments", { params });
  },
  getPaymentDetail(id) {
    return axiosClient.get(`/admin/payments/${id}`);
  },
  confirmPayment(id, payload) {
    return axiosClient.patch(`/admin/payments/${id}/confirm`, payload);
  },
  rejectPayment(id, payload) {
    return axiosClient.patch(`/admin/payments/${id}/reject`, payload);
  },
};
