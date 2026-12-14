import { useStore } from "@/stores/useAuthStore";
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const accessToken = useStore.getState().accessToken;
    if (accessToken) {
      config.headers["Authorization"] = `Bearer ${accessToken}`;
    }
    console.log(
      `[REQ] ${config.method?.toUpperCase()} ${config.url} — token: ${accessToken ? "attached" : "NONE"}`,
    );
    return config;
  },
  (error) => {
    console.error("Request Error:", error);
    return Promise.reject(error);
  },
);

// Extend the config type so we can attach a retry flag without `any`
type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = (): Promise<string | null> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshResponse = await axiosInstance.post(
        "/refresh",
        {},
        {
          withCredentials: true,
        },
      );

      const authHeader =
        refreshResponse.headers["authorization"] ||
        refreshResponse.headers["Authorization"];
      const newAccessToken = authHeader?.split(" ")[1];

      if (!newAccessToken) {
        useStore.getState().clearToken();
        return null;
      }

      useStore.getState().setToken(newAccessToken);

      const newRefreshTokenId =
        refreshResponse.headers["refresh-token-id"] ||
        refreshResponse.headers["Refresh-Token-ID"];
      if (newRefreshTokenId) {
        useStore.getState().setRefreshTokenId(newRefreshTokenId);
      }

      return newAccessToken;
    } catch {
      useStore.getState().clearToken();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    // Bail if no config, not a 401, or endpoint that shouldn't be retried
    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest.url?.includes("/login") ||
      originalRequest.url?.includes("/refresh")
    ) {
      return Promise.reject(error);
    }

    // Only retry once per request
    if (originalRequest._retry) {
      return Promise.reject(error);
    }
    originalRequest._retry = true;

    const newAccessToken = await refreshAccessToken();

    if (!newAccessToken) {
      return Promise.reject(error);
    }

    originalRequest.headers = originalRequest.headers || {};
    originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
    return axiosInstance(originalRequest);
  },
);

export default axiosInstance;
