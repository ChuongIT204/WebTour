import axiosClient from "./axiosClient";

export const tourApi = {
  getTours(params) {
    return axiosClient.get("/tours", { params });
  },
  getFilters() {
    return axiosClient.get("/tours/filters/options");
  },
  getTourDetail(id) {
    return axiosClient.get(`/tours/${id}`);
  },
  getTourById(id) {
    return this.getTourDetail(id);
  },
  getTourSchedules(id) {
    return axiosClient.get(`/tours/${id}/schedules`);
  },
  getScheduleDetail(maLich) {
    return axiosClient.get(`/tours/schedules/${maLich}`);
  },
};
