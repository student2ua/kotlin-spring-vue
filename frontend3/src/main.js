import { createApp, watch } from "vue";
import { createPinia } from "pinia";

import "vuetify/styles";
import "@mdi/font/css/materialdesignicons.css";
import "vxe-table/lib/style.css";
import "./styles/main.css";

import VxeUITable from "vxe-table";

import App from "./App.vue";
import router from "./router";
import vuetify from "./plugins/vuetify";
import { setUnauthorizedHandler } from "./plugins/http";
import { useAuthStore } from "./stores/auth";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(vuetify);
app.use(VxeUITable);

// Keep the initial theme attribute in sync (used by CSS and e2e tests).
// vxe-table has its own light/dark palette keyed by data-vxe-ui-theme.
function syncTheme(name) {
  document.documentElement.dataset.theme = name;
  document.documentElement.dataset.vxeUiTheme = name;
}

syncTheme(vuetify.theme.global.name.value);
watch(() => vuetify.theme.global.name.value, syncTheme);

// 401 -> drop the session and go back to the login screen.
setUnauthorizedHandler(() => {
  const auth = useAuthStore();
  // The token already caused a 401, so there is no point in logging it out
  // on the server again.
  auth.logout({ notifyServer: false });

  const current = router.currentRoute.value;
  if (current.meta.requiresAuth) {
    router.replace({ name: "login", query: { redirect: current.fullPath } });
  }
});

app.mount("#app");
