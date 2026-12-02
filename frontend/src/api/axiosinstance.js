import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Request interceptor: attach auth token to protected requests
axiosInstance.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle global HTTP/network errors consistently
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      if (status === 401) {
        console.warn("Unauthorized access (401).");
      } else if (status === 403) {
        console.warn("Forbidden access (403).");
      } else if (status === 404) {
        console.warn("Requested API endpoint not found (404).");
      } else if (status >= 500) {
        console.error("Server error:", status);
      }
    } else if (error.request) {
      console.error("No response received from server.");
    } else {
      console.error(`Request setup error: ${error.message}`);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
