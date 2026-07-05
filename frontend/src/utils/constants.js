export const STORAGE_KEYS = {
  token: "token",
  user: "user",
};

export const ROLES = {
  admin: "Admin",
  manager: "Quản trị viên",
  customer: "Khách hàng",
};

export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  adminDashboard: "/admin/dashboard",
};

export const AUTH_ERROR_CODES = ["NO_TOKEN", "INVALID_TOKEN", "ACCOUNT_LOCKED"];

export const BOOKING_STATUS = {
  WAITING_PAYMENT: "Chờ thanh toán",
  WAITING_CONFIRMATION: "Chờ xác nhận thanh toán",
  DEPOSITED: "Đã đặt cọc",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
  COMPLETED: "Đã hoàn thành",
};

export const PAYMENT_STATUS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  REJECTED: "Từ chối",
};

export const SCHEDULE_STATUS = {
  AVAILABLE: "Còn chỗ",
  FULL: "Hết chỗ",
  PAUSED: "Tạm ngưng",
  DEPARTED: "Đã khởi hành",
  FINISHED: "Đã kết thúc",
};

export const TOUR_REQUEST_STATUS = {
  WAITING: "Chờ tư vấn",
  PROCESSING: "Đang xử lý",
  QUOTED: "Đã báo giá",
  CREATED_TOUR: "Đã tạo tour",
  CANCELLED: "Đã hủy",
};

export const PAYMENT_METHODS = [
  "Chuyển khoản",
  "Thanh toán tại công ty",
];

export const PAYMENT_TYPES = [
  "Đặt cọc",
  "Thanh toán toàn bộ",
  "Thanh toán còn lại",
];

export function isAdmin(user) {
  return user?.quyen === ROLES.admin || user?.quyen === ROLES.manager;
}
