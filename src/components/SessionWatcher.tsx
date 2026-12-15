import { useEffect } from "react";
import axiosInstance from "../services/axiosInstance";
import { forceLogout } from "../services/session";
import { getAuth } from "../auth/authService";

const CHECK_EVERY_MS = 5 * 60 * 1000; // background check while the tab is open
const MIN_GAP_MS = 30 * 1000;         // don't re-check on every quick tab switch

/**
 * Logs the admin out as soon as the session is gone, even if they are idle:
 * - pings the API every 5 minutes and whenever the tab regains focus; the
 *   axios interceptor refreshes the token or forces logout if it can't;
 * - follows logouts from other tabs (localStorage `user` removed).
 * Mounted inside the protected layout only.
 */
const SessionWatcher = () => {
  useEffect(() => {
    let last = 0;
    const check = () => {
      if (!getAuth()) return forceLogout("expired");
      const now = Date.now();
      if (now - last < MIN_GAP_MS) return;
      last = now;
      axiosInstance.get("/admin/profile").catch(() => {
        /* 401 handling (refresh or logout) lives in the interceptor */
      });
    };

    const onVisible = () => document.visibilityState === "visible" && check();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "user" && !e.newValue) forceLogout("signed-out");
    };

    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
};

export default SessionWatcher;
