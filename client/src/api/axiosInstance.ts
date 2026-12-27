import axios from "axios";
import { useAuthStore } from "@/store/useAuthStore";

// An empty value means "same address as the website" (the Docker setup).
const BASE_URL: string = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8000";

// AI calls and PDF builds are slower than the rest of the API.
export const SLOW = { timeout: 120000 };

const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

export const jobSocketUrl = (jobId: string) =>
  `${(BASE_URL || window.location.origin).replace(/^http/, "ws")}/ws/jobs/${jobId}`;

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().user?.jwt_token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // The session expired or the account was disabled. Signing in with a wrong password is not that.
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

/** The server's explanation of a failed request, ready to show. */
export async function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): Promise<string> {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Cannot reach the server. Check your connection and try again.";
  let data = error.response.data;
  if (data instanceof Blob) {
    try {
      data = JSON.parse(await data.text());
    } catch {
      return fallback;
    }
  }
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
    const { loc, msg } = data.detail[0];
    return `${String(loc?.at(-1) ?? "Input").replaceAll("_", " ")}: ${msg}`;
  }
  return fallback;
}

export default api;
