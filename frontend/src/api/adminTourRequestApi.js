import axiosClient from "./axiosClient";

export const adminTourRequestApi = {
  getTourRequests(params) {
    return axiosClient.get("/admin/tour-requests", { params });
  },
  getTourRequestDetail(id) {
    return axiosClient.get(`/admin/tour-requests/${id}`);
  },
  updateTourRequestStatus(id, payload) {
    return axiosClient.patch(`/admin/tour-requests/${id}/status`, payload);
  },
  createPrivateTourFromRequest(id, payload) {
    return axiosClient.post(`/admin/tour-requests/${id}/create-private-tour`, payload);
  },
};
