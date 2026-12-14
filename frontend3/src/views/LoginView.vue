<template>
  <div class="login-page">
    <v-card class="login-card pa-6" elevation="8">
      <div class="text-center mb-6">
        <v-avatar color="primary" size="56" class="mb-3">
          <span class="text-h5 text-white font-weight-bold">M</span>
        </v-avatar>
        <h1 class="text-h5 font-weight-bold">Вхід до системи</h1>
        <p class="text-body-2 text-muted mt-1">Портал оцінок ХНЕУ ім. С. Кузнеця</p>
      </div>

      <v-form @submit.prevent="submit">
        <v-text-field
          v-model="username"
          label="Логін"
          autocomplete="username"
          prepend-inner-icon="mdi-account-outline"
          data-testid="login-username"
          class="mb-2"
        />
        <v-text-field
          v-model="password"
          label="Пароль"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          prepend-inner-icon="mdi-lock-outline"
          data-testid="login-password"
          class="mb-2"
        >
          <template #append-inner>
            <v-btn
              icon
              variant="text"
              size="small"
              :aria-label="
                showPassword ? 'Приховати пароль' : 'Показати пароль'
              "
              data-testid="login-password-toggle"
              @click="showPassword = !showPassword"
            >
              <v-icon>{{ showPassword ? "mdi-eye-off" : "mdi-eye" }}</v-icon>
            </v-btn>
          </template>
        </v-text-field>

        <v-alert
          v-if="error"
          type="error"
          variant="tonal"
          density="compact"
          class="mb-4"
          data-testid="login-error"
        >
          {{ error }}
        </v-alert>

        <v-btn
          type="submit"
          color="primary"
          size="large"
          block
          :loading="auth.loading"
          :disabled="!password"
          data-testid="login-submit"
        >
          Увійти
        </v-btn>
      </v-form>
    </v-card>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const username = ref("");
const password = ref("");
const showPassword = ref(false);
const error = ref("");

// Do not keep a stale login error after the user edits the credentials.
watch([username, password], () => {
  if (error.value) error.value = "";
});

async function submit() {
  error.value = "";

  if (!username.value || !password.value) {
    error.value = "Вкажіть логін і пароль";
    return;
  }

  try {
    await auth.login(username.value, password.value);
    const redirect =
      typeof route.query.redirect === "string" ? route.query.redirect : "/";
    router.replace(redirect);
  } catch (e) {
    // The production server answers 400 for invalid credentials, the demo
    // backend uses 401; both mean "wrong login or password".
    const status = e.response?.status;
    error.value =
      status === 400 || status === 401
        ? "Невірний логін або пароль"
        : "Не вдалося увійти. Спробуйте пізніше.";
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    radial-gradient(circle at 20% 20%, rgba(30, 90, 168, 0.18), transparent 45%),
    radial-gradient(circle at 80% 80%, rgba(0, 137, 123, 0.16), transparent 45%);
}

.login-card {
  width: 100%;
  max-width: 420px;
}
</style>
