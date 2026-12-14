<template>
  <v-btn
    icon
    :title="isDark ? 'Світла тема' : 'Темна тема'"
    data-testid="theme-toggle"
    @click="toggle"
  >
    <v-icon>{{ isDark ? "mdi-weather-sunny" : "mdi-weather-night" }}</v-icon>
  </v-btn>
</template>

<script setup>
import { computed } from "vue";
import { useTheme } from "vuetify";

const theme = useTheme();

const isDark = computed(() => theme.global.name.value === "dark");

function toggle() {
  const next = isDark.value ? "light" : "dark";
  theme.change(next);
  localStorage.setItem("theme", next);
}
</script>
