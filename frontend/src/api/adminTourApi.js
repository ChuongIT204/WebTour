import axiosClient from "./axiosClient";

export const adminTourApi = {
  getTours(params) {
    return axiosClient.get("/admin/tours", { params });
  },
  createTour(payload) {
    return axiosClient.post("/admin/tours", payload);
  },
  getTourDetail(id) {
    return axiosClient.get(`/admin/tours/${id}`);
  },
  updateTour(id, payload) {
    return axiosClient.patch(`/admin/tours/${id}`, payload);
  },
  updateTourStatus(id, payload) {
    return axiosClient.patch(`/admin/tours/${id}/status`, payload);
  },
  deleteTour(id) {
    return axiosClient.delete(`/admin/tours/${id}`);
  },
};
