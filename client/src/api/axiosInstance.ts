import axios, {type AxiosInstance,type AxiosRequestConfig,type AxiosResponse } from "axios";

const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

// Create instance
const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10 seconds timeout
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config: AxiosRequestConfig) => {
    try {
      const raw = localStorage.getItem("skillmatch-auth");
      if (!raw) return config;

      const parsed = JSON.parse(raw);

      const token =
        parsed?.state?.user?.jwt_token ||
        parsed?.state?.jwt_token ||
        null;

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn("Auth token parse failed:", err);
    }

    return config;
  },
  (error) => Promise.reject(error)
);



api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    console.error("API error:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;
