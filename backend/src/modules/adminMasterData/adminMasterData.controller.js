const service = require("./adminMasterData.service");
const { successResponse, errorResponse } = require("../../utils/response");

function fail(res, error, code) {
  return errorResponse(res, error.message || "Thao tác thất bại", error.code || code, error.statusCode || 500);
}

async function getCategories(req, res) {
  try { return successResponse(res, "Lấy danh sách danh mục tour thành công", await service.getCategories(req.query)); }
  catch (error) { return fail(res, error, "GET_CATEGORIES_FAILED"); }
}
async function createCategory(req, res) {
  try { return successResponse(res, "Thêm danh mục tour thành công", await service.createCategory(req.body || {}), 201); }
  catch (error) { return fail(res, error, "CREATE_CATEGORY_FAILED"); }
}
async function updateCategory(req, res) {
  try { return successResponse(res, "Cập nhật danh mục tour thành công", await service.updateCategory(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_CATEGORY_FAILED"); }
}
async function deleteCategory(req, res) {
  try { return successResponse(res, "Xóa danh mục tour thành công", await service.deleteCategory(req.params.id)); }
  catch (error) { return fail(res, error, "DELETE_CATEGORY_FAILED"); }
}

async function getRegions(req, res) {
  try { return successResponse(res, "Lấy danh sách khu vực thành công", await service.getRegions(req.query)); }
  catch (error) { return fail(res, error, "GET_REGIONS_FAILED"); }
}
async function createRegion(req, res) {
  try { return successResponse(res, "Thêm khu vực thành công", await service.createRegion(req.body || {}), 201); }
  catch (error) { return fail(res, error, "CREATE_REGION_FAILED"); }
}
async function updateRegion(req, res) {
  try { return successResponse(res, "Cập nhật khu vực thành công", await service.updateRegion(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_REGION_FAILED"); }
}
async function deleteRegion(req, res) {
  try { return successResponse(res, "Xóa khu vực thành công", await service.deleteRegion(req.params.id)); }
  catch (error) { return fail(res, error, "DELETE_REGION_FAILED"); }
}

async function getDestinations(req, res) {
  try { return successResponse(res, "Lấy danh sách địa điểm thành công", await service.getDestinations(req.query)); }
  catch (error) { return fail(res, error, "GET_DESTINATIONS_FAILED"); }
}
async function createDestination(req, res) {
  try { return successResponse(res, "Thêm địa điểm thành công", await service.createDestination(req.body || {}), 201); }
  catch (error) { return fail(res, error, "CREATE_DESTINATION_FAILED"); }
}
async function updateDestination(req, res) {
  try { return successResponse(res, "Cập nhật địa điểm thành công", await service.updateDestination(req.params.id, req.body || {})); }
  catch (error) { return fail(res, error, "UPDATE_DESTINATION_FAILED"); }
}
async function deleteDestination(req, res) {
  try { return successResponse(res, "Xóa địa điểm thành công", await service.deleteDestination(req.params.id)); }
  catch (error) { return fail(res, error, "DELETE_DESTINATION_FAILED"); }
}

module.exports = {
  getCategories, createCategory, updateCategory, deleteCategory,
  getRegions, createRegion, updateRegion, deleteRegion,
  getDestinations, createDestination, updateDestination, deleteDestination,
};
