import { defineStore } from "pinia";

import { authApi } from "@/api/auth";
import { TOKEN_KEY } from "@/plugins/http";

const USER_KEY = "f3-user";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: sessionStorage.getItem(TOKEN_KEY) || "",
    username: sessionStorage.getItem(USER_KEY) || "",
    loading: false,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },

  actions: {
    async login(username, password) {
      this.loading = true;
      try {
        const { data } = await authApi.signIn({ username, password });
        this.token = data.accessToken;
        this.username = data.username || username;
        sessionStorage.setItem(TOKEN_KEY, this.token);
        sessionStorage.setItem(USER_KEY, this.username);
        return data;
      } finally {
        this.loading = false;
      }
    },

    logout({ notifyServer = true } = {}) {
      const token = this.token;

      this.token = "";
      this.username = "";
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);

      if (notifyServer && token) {
        // Fire-and-forget: the production endpoint only writes an audit log,
        // and logout must work even when the server is unreachable.
        authApi.signOut(token).catch(() => {});
      }
    },
  },
});
