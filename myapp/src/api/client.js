import axios from "axios";

export const TOKEN_STORAGE_KEY = "attendpulse-token";

const rawApiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: rawApiUrl,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginReq = error.config?.url?.includes("/auth/login");
      if (!isLoginReq) {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        window.dispatchEvent(new Event("attendpulse:unauthorized"));
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = "Something went wrong") {
  return (
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}
