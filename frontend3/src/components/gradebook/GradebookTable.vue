<template>
  <vxe-table
    class="gradebook-table"
    :data="rows"
    height="100%"
    border
    :row-config="{ isHover: true }"
    :column-config="{ resizable: false }"
    :cell-class-name="cellClass"
    :scroll-x="{ enabled: false }"
    :scroll-y="{ enabled: false }"
  >
    <vxe-column
      field="fullName"
      title="ПІБ"
      fixed="left"
      min-width="240"

    />

    <vxe-colgroup
      v-for="lesson in lessons"
      :key="lesson.id"
      :title="lesson.label"
      align="center"
    >
      <vxe-column
        v-if="lesson.absentField"
        :field="lesson.absentField"
        title="Пропуск"
        width="75"
        align="center"
      >
        <template #default="{ row }">
          <input
            class="absence-input"
            :data-testid="`absence-${row.id}-${lesson.id}`"
            :aria-label="`${row.fullName}: пропуск ${lesson.label}`"
            type="checkbox"
            :checked="Boolean(row[lesson.absentField])"
            @change="onAbsenceChange(row, lesson, $event)"
          />
        </template>
      </vxe-column>

      <vxe-column
        v-for="grade in lesson.grades"
        :key="grade.field"
        :field="grade.field"
        :title="grade.label"
        width="110"
        align="center"
      >
        <template #default="{ row }">
          <input
            class="grade-input"
            :class="{ 'is-error': Boolean(row.__errors[grade.field]) }"
            :data-testid="`grade-${row.id}-${grade.field}`"
            :aria-label="`${row.fullName}: ${grade.label}`"
            inputmode="decimal"
            type="text"
            :value="row[grade.field] ?? ''"
            @change="onGradeChange(row, grade, $event)"
            @keydown.enter.prevent="$event.target.blur()"
          />
        </template>
      </vxe-column>
    </vxe-colgroup>

    <vxe-column
      field="__sum"
      title="Сума балів"
      width="65"
      align="center"
      fixed="right"
    >
      <template #default="{ row }">
        <span :data-testid="`sum-${row.id}`">{{
          formatNumber(row.__sum)
        }}</span>
      </template>
    </vxe-column>

    <vxe-column
      field="__absences"
      title="Пропуски, год"
      width="90"
      align="center"
      fixed="right"
    >
      <template #default="{ row }">
        <span :data-testid="`absences-${row.id}`">{{ row.__absences }}</span>
      </template>
    </vxe-column>
  </vxe-table>
</template>

<script setup>
import { ref, watch } from "vue";

import { gradebookApi } from "@/api/gradebook";
import {
  SUM_LIMIT,
  gradeMax,
  parseGrade,
  recalcRow,
  round2,
  sumGrades,
} from "@/utils/grades";

const props = defineProps({
  lessons: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  context: { type: Object, required: true },
});

const emit = defineEmits(["saved", "failed"]);

// Canonical value of a missed pair in the legacy save protocol. The server
// gives it per lesson (`absentValue`); the constant is only a fallback.
const DEFAULT_ABSENT_VALUE = "H  H";

// Last values confirmed by the server: `${rowId}:${field}` -> value.
const saved = ref(new Map());

function resetSaved() {
  const map = new Map();
  for (const row of props.rows) {
    for (const lesson of props.lessons) {
      if (lesson.absentField) {
        map.set(
          `${row.id}:${lesson.absentField}`,
          Boolean(row[lesson.absentField])
        );
      }
      for (const grade of lesson.grades ?? []) {
        map.set(`${row.id}:${grade.field}`, row[grade.field] ?? null);
      }
    }
  }
  saved.value = map;
}

watch([() => props.rows, () => props.lessons], resetSaved, { immediate: true });

function cellClass({ row, column }) {
  if (row.__errors?.[column.field]) return "cell-error";
  if (row.__saving?.[column.field]) return "cell-saving";
  return "";
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "0";
  return String(Number.isInteger(value) ? value : round2(value));
}

function absentValue(lesson) {
  return lesson.absentValue || DEFAULT_ABSENT_VALUE;
}

function applyValue(row, field, value, input, inputProp) {
  row[field] = value;
  recalcRow(row, props.lessons);
  if (!input) return;
  input[inputProp] =
    inputProp === "checked" ? Boolean(value) : (value ?? "");
}

function onGradeChange(row, grade, event) {
  const input = event.target;
  const field = grade.field;
  const key = `${row.id}:${field}`;
  const oldValue = saved.value.get(key) ?? null;
  const max = gradeMax(grade);
  const parsed = parseGrade(input.value, max);

  if (!parsed.ok) {
    fail(row, field, input, oldValue, parsed.message, "value");
    return;
  }

  const value = parsed.value;

  if (value === oldValue) {
    row.__errors[field] = "";
    input.value = value ?? "";
    return;
  }

  if (value !== null) {
    const otherSum =
      sumGrades(row, props.lessons) -
      (typeof oldValue === "number" ? oldValue : 0);

    if (otherSum + value > SUM_LIMIT) {
      fail(
        row,
        field,
        input,
        oldValue,
        `Сума балів не може перевищувати ${SUM_LIMIT}`,
        "value"
      );
      return;
    }
  }

  row.__errors[field] = "";
  applyValue(row, field, value, input, "value");

  persist({
    row,
    field,
    oldValue,
    value,
    oldSerialized: oldValue == null ? "" : String(oldValue),
    newSerialized: value == null ? "" : String(value),
    input,
    inputProp: "value",
  });
}

function onAbsenceChange(row, lesson, event) {
  const input = event.target;
  const field = lesson.absentField;
  const key = `${row.id}:${field}`;
  const oldValue = saved.value.get(key) ?? false;
  const value = input.checked;

  if (value === oldValue) return;

  row.__errors[field] = "";
  applyValue(row, field, value, input, "checked");

  // The legacy save endpoint stores MARK = 3 for "H  H" and removes the row
  // for an empty value, so the boolean maps onto those two canonical strings.
  const mark = absentValue(lesson);
  persist({
    row,
    field,
    oldValue,
    value,
    oldSerialized: oldValue ? mark : "",
    newSerialized: value ? mark : "",
    input,
    inputProp: "checked",
  });
}

function fail(row, field, input, oldValue, message, inputProp) {
  applyValue(row, field, oldValue, input, inputProp);
  row.__errors[field] = message;
  emit("failed", message);
}

async function persist({
  row,
  field,
  oldValue,
  value,
  oldSerialized,
  newSerialized,
  input,
  inputProp,
}) {
  row.__saving[field] = true;

  try {
    await gradebookApi.saveCell(
      props.context.subjectId,
      props.context.lessonTypeId,
      props.context.groupId,
      {
        row: row.id,
        prop: field,
        oldValue: oldSerialized,
        newValue: newSerialized,
      }
    );

    saved.value.set(`${row.id}:${field}`, value);
    row.__errors[field] = "";
    emit("saved");
  } catch {
    applyValue(row, field, oldValue, input, inputProp);
    row.__errors[field] = "Не вдалося зберегти";
    emit("failed", "Не вдалося зберегти зміну");
  } finally {
    row.__saving[field] = false;
  }
}
</script>

<style scoped>
.gradebook-table {
  height: 100%;
  border-radius: 12px;
  overflow: hidden;
}

.grade-input {
  width: 100%;
  min-width: 64px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: center;
}

.grade-input:hover {
  border-color: rgba(128, 128, 128, 0.45);
}

.grade-input:focus {
  outline: 2px solid var(--v-theme-primary, #1e5aa8);
  outline-offset: -2px;
}

.grade-input.is-error {
  border-color: var(--v-theme-error, #d32f2f);
  background: rgba(211, 47, 47, 0.12);
}

.absence-input {
  width: 18px;
  height: 18px;
  accent-color: var(--v-theme-primary, #1e5aa8);
  cursor: pointer;
}

:deep(.cell-error) {
  background: rgba(211, 47, 47, 0.08) !important;
}

:deep(.cell-saving) {
  opacity: 0.55;
}

:deep(.vxe-header--column) {
  font-weight: 600;
}
</style>
