const service = require("./adminSchedule.service");
const { successResponse, errorResponse } = require("../../utils/response");

function fail(res, error, code) {
  return errorResponse(res, error.message || "Thao tác thất bại", error.code || code, error.statusCode || 500);
}

async function getSchedules(req, res) {
  try { return successResponse(res, "Lấy danh sách lịch tour thành công", await service.getSchedules(req.query)); }
  catch (error) { return fail(res, error, "GET_SCHEDULES_FAILED"); }
}
async function getScheduleDetail(req, res) {
  try { return successResponse(res, "Lấy chi tiết lịch tour thành công", await service.getScheduleDetail(req.params.id)); }
  catch (error) { return fail(res, error, "GET_SCHEDULE_DETAIL_FAILED"); }
}
async function createSchedule(req, res) {
  try { return successResponse(res, "Tạo lịch tour thành công", await service.createSchedule(req.body || {}), 201); }
  catch (error) { return fail(res, error, "CREATE_SCHEDULE_FAILED"); }
}
async function updateSchedule(req, res) {
  try { return successResponse(res, "Cập nhật lịch tour thành công", await service.updateSchedule(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_SCHEDULE_FAILED"); }
}
async function updateScheduleStatus(req, res) {
  try { return successResponse(res, "Cập nhật trạng thái lịch tour thành công", await service.updateScheduleStatus(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_SCHEDULE_STATUS_FAILED"); }
}

module.exports = { getSchedules, getScheduleDetail, createSchedule, updateSchedule, updateScheduleStatus };
