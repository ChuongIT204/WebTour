import axios from "axios";
import { AUTH_ERROR_CODES, STORAGE_KEYS } from "../utils/constants";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});

function clearAuthStorage() {
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.user);
}

function isStoredGuestSession() {
  try {
    const user = JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || "null");
    return Boolean(user?.la_khach_vang_lai);
  } catch {
    return false;
  }
}

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.token);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const backendData = error.response?.data;
    const errorCode = backendData?.error;
    const message = backendData?.message || error.message || "Có lỗi xảy ra";

    if ((status === 401 || status === 403) && AUTH_ERROR_CODES.includes(errorCode)) {
      const guestSession = isStoredGuestSession();
      clearAuthStorage();
      window.dispatchEvent(new CustomEvent("auth:logout", {
        detail: { redirect: !guestSession },
      }));

      if (!guestSession && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject({
      status,
      code: errorCode,
      message,
      data: backendData,
    });
  }
);

export default axiosClient;
