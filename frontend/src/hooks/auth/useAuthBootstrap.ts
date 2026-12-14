// hooks/useAuthBootstrap.ts
import { useEffect } from "react";
import axiosInstance from "@/utils/AxiosInterceptor";
import { useStore } from "@/stores/useAuthStore";
import { jwtDecode } from "jwt-decode";

let bootstrapStarted = false;

export function useAuthBootstrap(hasSession: boolean) {
  useEffect(() => {
    if (bootstrapStarted || useStore.getState().isBootstrapped) return;

    bootstrapStarted = true;

    // Guest: no cookie on the request → skip /refresh entirely
    if (!hasSession) {
      useStore.getState().setBootstrapped(true);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await axiosInstance.post(
          "/refresh",
          {},
          {
            withCredentials: true,
          },
        );
        if (cancelled) return;

        const authHeader =
          res.headers["authorization"] || res.headers["Authorization"];
        const newAccess = authHeader?.split(" ")[1];

        if (!newAccess) {
          useStore.getState().clearToken();
          return;
        }

        const newRefreshId =
          res.headers["refresh-token-id"] || res.headers["Refresh-Token-ID"];

        useStore.getState().setToken(newAccess);
        if (newRefreshId) useStore.getState().setRefreshTokenId(newRefreshId);

        const payload = jwtDecode(newAccess) as { id: string; role: string };
        useStore.getState().setId(Number(payload.id));
        useStore.getState().setRole(payload.role);
      } catch {
        // No valid cookie — guest. Nothing to do.
        if (!cancelled) useStore.getState().clearToken();
      } finally {
        if (!cancelled) useStore.getState().setBootstrapped(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);
}
