<template>
  <v-navigation-drawer
    v-model="visible"
    :rail="rail && !mobile"
    :permanent="!mobile"
    :temporary="mobile"
    width="240"
  >
    <v-list nav density="comfortable">
      <v-list-item
        to="/"
        prepend-icon="mdi-home-outline"
        title="Головна"
        data-testid="nav-home"
      />
      <v-list-item
        to="/grades"
        prepend-icon="mdi-clipboard-text-outline"
        title="Оцінки"
        data-testid="nav-grades"
      />
    </v-list>

    <template #append>
      <div class="pa-3 text-caption text-muted">
        <span v-if="!rail">ХНЕУ ім. С. Кузнеця</span>
      </div>
    </template>
  </v-navigation-drawer>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  modelValue: { type: Boolean, default: true },
  rail: { type: Boolean, default: false },
  mobile: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value),
});
</script>
