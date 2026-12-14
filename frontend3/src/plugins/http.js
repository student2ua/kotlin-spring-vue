import axios from "axios";

export const TOKEN_KEY = "f3-token";

// In dev BASE_URL is "/" and Vite proxies "/api" to Spring Boot (/openAPI).
// In prod BASE_URL is "/openAPI/" and the API lives at "/openAPI/api".
export const http = axios.create({
  baseURL: `${import.meta.env.BASE_URL}api`,
  headers: { "Content-Type": "application/json" },
});

let unauthorizedHandler = () => {};

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

http.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuthHandler) {
      unauthorizedHandler(error);
    }
    return Promise.reject(error);
  }
);

export default http;
