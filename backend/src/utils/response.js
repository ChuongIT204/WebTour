function successResponse(res, message, data = null, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

function paginatedResponse(res, message, data = [], pagination = {}, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination
  });
}

function errorResponse(res, message, error = "ERROR", statusCode = 500) {
  return res.status(statusCode).json({
    success: false,
    message,
    error
  });
}

module.exports = {
  successResponse,
  paginatedResponse,
  errorResponse
};
