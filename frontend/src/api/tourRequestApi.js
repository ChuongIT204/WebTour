import axiosClient from "./axiosClient";

export const tourRequestApi = {
  createTourRequest(payload) {
    return axiosClient.post("/tour-requests", payload);
  },
  getMyTourRequests(params) {
    return axiosClient.get("/tour-requests/my", { params });
  },
  getMyTourRequestDetail(id) {
    return axiosClient.get(`/tour-requests/my/${id}`);
  },
};
