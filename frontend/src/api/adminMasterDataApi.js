import axiosClient from "./axiosClient";

export const adminMasterDataApi = {
  getCategories(params) {
    return axiosClient.get("/admin/master-data/categories", { params });
  },
  createCategory(payload) {
    return axiosClient.post("/admin/master-data/categories", payload);
  },
  updateCategory(id, payload) {
    return axiosClient.patch(`/admin/master-data/categories/${id}`, payload);
  },
  deleteCategory(id) {
    return axiosClient.delete(`/admin/master-data/categories/${id}`);
  },
  getRegions(params) {
    return axiosClient.get("/admin/master-data/regions", { params });
  },
  createRegion(payload) {
    return axiosClient.post("/admin/master-data/regions", payload);
  },
  updateRegion(id, payload) {
    return axiosClient.patch(`/admin/master-data/regions/${id}`, payload);
  },
  deleteRegion(id) {
    return axiosClient.delete(`/admin/master-data/regions/${id}`);
  },
  getDestinations(params) {
    return axiosClient.get("/admin/master-data/destinations", { params });
  },
  createDestination(payload) {
    return axiosClient.post("/admin/master-data/destinations", payload);
  },
  updateDestination(id, payload) {
    return axiosClient.patch(`/admin/master-data/destinations/${id}`, payload);
  },
  deleteDestination(id) {
    return axiosClient.delete(`/admin/master-data/destinations/${id}`);
  },
};
