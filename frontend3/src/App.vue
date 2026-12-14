<template>
  <v-app>
    <router-view v-if="isPublic" />
    <AppLayout v-else />
  </v-app>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";

import AppLayout from "@/layouts/AppLayout.vue";

const route = useRoute();
const isPublic = computed(() => route.meta.public === true);
</script>
