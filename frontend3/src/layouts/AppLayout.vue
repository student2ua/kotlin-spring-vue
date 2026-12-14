<template>
  <v-app-bar border flat density="comfortable">
    <v-app-bar-nav-icon
      data-testid="drawer-toggle"
      @click="toggleDrawer"
    />
    <v-toolbar-title class="font-weight-bold">Mark</v-toolbar-title>

    <v-spacer />

    <ThemeToggle />

    <v-menu>
      <template #activator="{ props }">
        <v-btn icon class="ml-2" v-bind="props" data-testid="user-menu">
          <v-avatar color="primary" size="34">
            <span class="text-uppercase text-body-2">{{ initials }}</span>
          </v-avatar>
        </v-btn>
      </template>

      <v-list density="compact">
        <v-list-item
          :title="auth.username || 'Користувач'"
          prepend-icon="mdi-account-outline"
        />
        <v-divider />
        <v-list-item
          title="Вийти"
          prepend-icon="mdi-logout"
          data-testid="logout"
          @click="logout"
        />
      </v-list>
    </v-menu>
  </v-app-bar>

  <AppDrawer v-model="drawer" :rail="rail" :mobile="mobile" />

  <v-main>
    <router-view />
  </v-main>
</template>

<script setup>
import { computed, ref } from "vue";
import { useDisplay } from "vuetify";
import { useRouter } from "vue-router";

import AppDrawer from "@/components/AppDrawer.vue";
import ThemeToggle from "@/components/ThemeToggle.vue";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const router = useRouter();
const { mobile } = useDisplay();

const drawer = ref(true);
const rail = ref(false);

const initials = computed(() => {
  const name = auth.username || "";
  return name.slice(0, 2) || "MK";
});

function toggleDrawer() {
  if (mobile.value) {
    drawer.value = !drawer.value;
  } else {
    rail.value = !rail.value;
  }
}

function logout() {
  auth.logout();
  router.replace({ name: "login" });
}
</script>
