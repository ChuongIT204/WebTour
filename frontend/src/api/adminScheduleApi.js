import axiosClient from "./axiosClient";

export const adminScheduleApi = {
  getSchedules(params) {
    return axiosClient.get("/admin/schedules", { params });
  },
  createSchedule(payload) {
    return axiosClient.post("/admin/schedules", payload);
  },
  getScheduleDetail(id) {
    return axiosClient.get(`/admin/schedules/${id}`);
  },
  updateSchedule(id, payload) {
    return axiosClient.patch(`/admin/schedules/${id}`, payload);
  },
  updateScheduleStatus(id, payload) {
    return axiosClient.patch(`/admin/schedules/${id}/status`, payload);
  },
};
