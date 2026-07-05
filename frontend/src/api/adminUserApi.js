import axiosClient from "./axiosClient";

export const adminUserApi = {
  getUsers(params) {
    return axiosClient.get("/admin/users", { params });
  },
  getRoles() {
    return axiosClient.get("/admin/users/roles");
  },
  getUserDetail(id) {
    return axiosClient.get(`/admin/users/${id}`);
  },
  updateUserStatus(id, payload) {
    return axiosClient.patch(`/admin/users/${id}/status`, payload);
  },
  updateUserRole(id, payload) {
    return axiosClient.patch(`/admin/users/${id}/role`, payload);
  },
};
