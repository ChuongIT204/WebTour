const BOOKING_STATUS = {
  WAITING_PAYMENT: "Chờ thanh toán",
  WAITING_PAYMENT_CONFIRMATION: "Chờ xác nhận thanh toán",
  DEPOSITED: "Đã đặt cọc",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
  COMPLETED: "Đã hoàn thành",
};

const SCHEDULE_STATUS = {
  AVAILABLE: "Còn chỗ",
  FULL: "Hết chỗ",
  PAUSED: "Tạm ngưng",
  DEPARTED: "Đã khởi hành",
  FINISHED: "Đã kết thúc",
};

const TOUR_STATUS = {
  ACTIVE: "Đang hoạt động",
  PAUSED: "Tạm ngưng",
  STOPPED: "Ngừng bán",
};

const PAYMENT_STATUS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  REJECTED: "Từ chối",
};

const TOUR_REQUEST_STATUS = {
  WAITING: "Chờ tư vấn",
  PROCESSING: "Đang xử lý",
  QUOTED: "Đã báo giá",
  CREATED_TOUR: "Đã tạo tour",
  CANCELLED: "Đã hủy",
};

module.exports = {
  BOOKING_STATUS,
  SCHEDULE_STATUS,
  TOUR_STATUS,
  PAYMENT_STATUS,
  TOUR_REQUEST_STATUS,
};
