<template>
  <v-card variant="flat" class="pa-3">
    <v-row density="compact">
      <v-col cols="12" md="4">
        <v-select
          :model-value="subjectId"
          :items="subjects"
          item-title="name"
          item-value="id"
          label="Предмет"
          prepend-inner-icon="mdi-book-outline"
          :loading="loadingSubjects"
          data-testid="subject-select"
          hide-details
          clearable
          @update:model-value="emit('update:subjectId', $event ?? null)"
        />
      </v-col>

      <v-col cols="12" md="4">
        <v-select
          :model-value="lessonTypeId"
          :items="lessonTypes"
          item-title="name"
          item-value="id"
          label="Тип викладання"
          prepend-inner-icon="mdi-school-outline"
          :disabled="subjectId == null"
          :loading="loadingLessonTypes"
          data-testid="lessontype-select"
          hide-details
          clearable
          @update:model-value="emit('update:lessonTypeId', $event ?? null)"
        />
      </v-col>

      <v-col cols="12" md="4">
        <v-select
          :model-value="groupId"
          :items="groups"
          item-title="name"
          item-value="id"
          label="Група"
          prepend-inner-icon="mdi-account-group-outline"
          :disabled="lessonTypeId == null"
          :loading="loadingGroups"
          data-testid="group-select"
          hide-details
          clearable
          @update:model-value="emit('update:groupId', $event ?? null)"
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup>
defineProps({
  subjects: { type: Array, default: () => [] },
  lessonTypes: { type: Array, default: () => [] },
  groups: { type: Array, default: () => [] },
  subjectId: { type: [Number, String], default: null },
  lessonTypeId: { type: [Number, String], default: null },
  groupId: { type: [Number, String], default: null },
  loadingSubjects: { type: Boolean, default: false },
  loadingLessonTypes: { type: Boolean, default: false },
  loadingGroups: { type: Boolean, default: false },
});

const emit = defineEmits([
  "update:subjectId",
  "update:lessonTypeId",
  "update:groupId",
]);
</script>
