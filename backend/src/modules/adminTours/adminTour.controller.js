const service = require("./adminTour.service");
const { successResponse, errorResponse } = require("../../utils/response");

function fail(res, error, code) {
  return errorResponse(res, error.message || "Thao tác thất bại", error.code || code, error.statusCode || 500);
}

async function getTours(req, res) {
  try { return successResponse(res, "Lấy danh sách tour thành công", await service.getTours(req.query)); }
  catch (error) { return fail(res, error, "GET_TOURS_FAILED"); }
}
async function getTourDetail(req, res) {
  try { return successResponse(res, "Lấy chi tiết tour thành công", await service.getTourDetail(req.params.id)); }
  catch (error) { return fail(res, error, "GET_TOUR_DETAIL_FAILED"); }
}
async function createTour(req, res) {
  try { return successResponse(res, "Tạo tour thành công", await service.createTour(req.body || {}, req.user), 201); }
  catch (error) { return fail(res, error, "CREATE_TOUR_FAILED"); }
}
async function updateTour(req, res) {
  try { return successResponse(res, "Cập nhật tour thành công", await service.updateTour(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_TOUR_FAILED"); }
}
async function updateTourStatus(req, res) {
  try { return successResponse(res, "Cập nhật trạng thái tour thành công", await service.updateTourStatus(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_TOUR_STATUS_FAILED"); }
}
async function deleteTour(req, res) {
  try { return successResponse(res, "Xóa tour thành công", await service.deleteTour(req.params.id)); }
  catch (error) { return fail(res, error, "DELETE_TOUR_FAILED"); }
}

module.exports = { getTours, getTourDetail, createTour, updateTour, updateTourStatus, deleteTour };
