import http from "@/plugins/http";

// The sign-in form uses "email" as the username, see AuthController on the backend.
export const authApi = {
  signIn({ username, password }) {
    return http.post("/auth/signin", { email: username, password });
  },

  /**
   * Best-effort logout. The production endpoint only writes an audit log line
   * for now (JWT blacklist is a TODO there), so the UI never waits for it.
   * The explicit header is required because the token is cleared from the
   * session before this request is sent.
   */
  signOut(token) {
    return http.delete("/auth/signin", {
      headers: { Authorization: `Bearer ${token}` },
      // Do not run the global 401 handler for a failed logout: it would call
      // logout() again and could recurse.
      skipAuthHandler: true,
    });
  },
};
