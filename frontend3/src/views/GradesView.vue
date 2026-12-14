<template>
  <v-container class="page grades-page" fluid>
    <v-breadcrumbs :items="breadcrumbs" density="comfortable" class="px-0" />

    <GradebookToolbar
      v-model:subjectId="subjectId"
      v-model:lessonTypeId="lessonTypeId"
      v-model:groupId="groupId"
      :subjects="subjects"
      :lesson-types="lessonTypes"
      :groups="groups"
      :loading-subjects="loadingSubjects"
      :loading-lesson-types="loadingLessonTypes"
      :loading-groups="loadingGroups"
    />

    <v-alert
      v-if="errorMessage"
      type="error"
      variant="tonal"
      class="mt-4"
      data-testid="grades-error"
    >
      {{ errorMessage }}
    </v-alert>

    <v-card
      v-if="groupId == null"
      class="mt-4 pa-10 text-center"
      variant="tonal"
    >
      <v-icon size="48" class="mb-3">mdi-table-large</v-icon>
      <div class="text-subtitle-1">
        Оберіть предмет, тип викладання та групу
      </div>
      <div class="text-body-2 text-muted mt-1">
        Після цього зʼявиться журнал оцінок і пропусків.
      </div>
    </v-card>

    <template v-else>
      <v-progress-linear
        v-if="loadingTable"
        indeterminate
        class="mt-6"
        data-testid="grades-loading"
      />

      <div v-if="meta" class="mt-4 text-body-2 text-muted">
        {{ meta.subject?.name }} · {{ meta.lessonType?.name }} ·
        {{ meta.group?.name }}
        <span v-if="meta.semester">
          · семестр {{ meta.semester.term }}, {{ meta.semester.year }}
        </span>
      </div>

      <div v-if="gradebook && rows.length" class="gradebook-host">
        <GradebookTable
          :lessons="lessons"
          :rows="rows"
          :context="context"
          @saved="showMessage('Збережено', 'success')"
          @failed="showMessage($event, 'error')"
        />
      </div>

      <v-alert
        v-else-if="!loadingTable && gradebook"
        type="info"
        variant="tonal"
        class="mt-4"
        data-testid="grades-empty"
      >
        Для цієї групи ще немає студентів або занять.
      </v-alert>
    </template>

    <v-snackbar
      v-model="snackbar.visible"
      :color="snackbar.color"
      :timeout="3000"
      data-testid="snackbar"
    >
      {{ snackbar.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";

import GradebookTable from "@/components/gradebook/GradebookTable.vue";
import GradebookToolbar from "@/components/gradebook/GradebookToolbar.vue";
import { gradebookApi } from "@/api/gradebook";
import { recalcRow } from "@/utils/grades";

const subjects = ref([]);
const lessonTypes = ref([]);
const groups = ref([]);

const subjectId = ref(null);
const lessonTypeId = ref(null);
const groupId = ref(null);

const loadingSubjects = ref(false);
const loadingLessonTypes = ref(false);
const loadingGroups = ref(false);
const loadingTable = ref(false);

const errorMessage = ref("");
const gradebook = ref(null);
const rows = ref([]);

const snackbar = reactive({ visible: false, text: "", color: "success" });

const lessons = computed(() => gradebook.value?.lessons ?? []);
const meta = computed(() => gradebook.value?.meta ?? null);
const context = computed(() => ({
  subjectId: subjectId.value,
  lessonTypeId: lessonTypeId.value,
  groupId: groupId.value,
}));

const subjectName = computed(
  () => subjects.value.find((item) => item.id === subjectId.value)?.name ?? ""
);
const lessonTypeName = computed(
  () =>
    lessonTypes.value.find((item) => item.id === lessonTypeId.value)?.name ?? ""
);
const groupName = computed(
  () => groups.value.find((item) => item.id === groupId.value)?.name ?? ""
);

const breadcrumbs = computed(() =>
  [
    { title: "Головна", to: "/" },
    { title: "Оцінки", to: "/grades" },
    subjectName.value && { title: subjectName.value, disabled: true },
    lessonTypeName.value && { title: lessonTypeName.value, disabled: true },
    groupName.value && { title: groupName.value, disabled: true },
  ].filter(Boolean)
);

function showMessage(text, color = "success") {
  snackbar.text = text;
  snackbar.color = color;
  snackbar.visible = true;
}

function resetTable() {
  gradebook.value = null;
  rows.value = [];
  errorMessage.value = "";
}

async function loadGradebook() {
  if (
    subjectId.value == null ||
    lessonTypeId.value == null ||
    groupId.value == null
  ) {
    return;
  }

  loadingTable.value = true;
  errorMessage.value = "";

  try {
    const data = await gradebookApi.getGradebook(
      subjectId.value,
      lessonTypeId.value,
      groupId.value
    );

    const lessonsList = data.lessons ?? [];
    gradebook.value = data;
    rows.value = (data.students ?? []).map((student) =>
      recalcRow(
        {
          id: student.id,
          fullName: student.fullName,
          ...(student.values ?? {}),
          __sum: 0,
          __absences: 0,
          __errors: {},
          __saving: {},
        },
        lessonsList
      )
    );
  } catch {
    resetTable();
    errorMessage.value = "Не вдалося завантажити таблицю оцінок";
  } finally {
    loadingTable.value = false;
  }
}

onMounted(async () => {
  loadingSubjects.value = true;
  try {
    subjects.value = await gradebookApi.getSubjects();
  } catch {
    errorMessage.value = "Не вдалося завантажити список предметів";
  } finally {
    loadingSubjects.value = false;
  }
});

watch(subjectId, async (id, previous) => {
  if (id === previous) return;

  lessonTypeId.value = null;
  lessonTypes.value = [];
  groups.value = [];
  resetTable();

  if (id == null) return;

  loadingLessonTypes.value = true;
  try {
    lessonTypes.value = await gradebookApi.getLessonTypes(id);
  } catch {
    errorMessage.value = "Не вдалося завантажити типи викладання";
  } finally {
    loadingLessonTypes.value = false;
  }
});

watch(lessonTypeId, async (id, previous) => {
  if (id === previous) return;

  groupId.value = null;
  groups.value = [];
  resetTable();

  if (id == null || subjectId.value == null) return;

  loadingGroups.value = true;
  try {
    groups.value = await gradebookApi.getGroups(subjectId.value, id);
  } catch {
    errorMessage.value = "Не вдалося завантажити групи";
  } finally {
    loadingGroups.value = false;
  }
});

watch(groupId, async (id, previous) => {
  if (id === previous) return;

  resetTable();

  if (id == null) return;

  await loadGradebook();
});
</script>

<style scoped>
/* Let the gradebook fill the remaining viewport height instead of a fixed vh. */
.grades-page {
  display: flex;
  flex-direction: column;
  height: calc(
    100vh - var(--v-layout-top, 64px) - var(--v-layout-bottom, 0px)
  );
  min-height: 440px;
}

.gradebook-host {
  display: flex;
  flex: 1 1 auto;
  min-height: 320px;
  margin-top: 16px;
}
</style>
