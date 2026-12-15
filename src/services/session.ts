import axios from "axios";
import { clearAuth } from "../auth/authService";

/**
 * Forced logout used when the session can no longer be renewed (refresh token
 * expired/revoked). Clears local auth, tells the server (best effort) and does
 * a full navigation to /login so every bit of in-memory state is dropped.
 * Other open tabs follow via the `storage` event (see SessionWatcher).
 */
let loggingOut = false;

export const LOGIN_PATH = "/login";

export const forceLogout = (reason: "expired" | "signed-out" = "expired") => {
  if (loggingOut) return;
  loggingOut = true;

  clearAuth();

  // Plain axios (no interceptors) so this can never loop back into a refresh.
  axios
    .post(`${import.meta.env.VITE_API_BASE_URL}/auth/logout`, {}, { withCredentials: true })
    .catch(() => {});

  if (window.location.pathname !== LOGIN_PATH) {
    window.location.replace(`${LOGIN_PATH}?session=${reason}`);
  } else {
    loggingOut = false;
  }
};
