export const SUM_LIMIT = 100;

// The production save endpoint rejects marks above 99 ("mark > 99" -> 400),
// so 99 is the safe default maximum for a column without its own `max`.
export const DEFAULT_GRADE_MAX = 99;

// One missed pair is two academic hours in the progress reports.
export const HOURS_PER_ABSENCE = 2;

const GRADE_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;

export function gradeMax(grade) {
  return Number.isFinite(grade?.max) && grade.max > 0
    ? grade.max
    : DEFAULT_GRADE_MAX;
}

export function round2(value) {
  return Math.round(value * 100) / 100;
}

export function sumGrades(row, lessons) {
  let sum = 0;
  for (const lesson of lessons) {
    for (const grade of lesson.grades ?? []) {
      const value = row[grade.field];
      if (typeof value === "number" && Number.isFinite(value)) {
        sum += value;
      }
    }
  }
  return round2(sum);
}

export function countAbsences(row, lessons) {
  let count = 0;
  for (const lesson of lessons) {
    if (lesson.absentField && row[lesson.absentField]) count += 1;
  }
  return count;
}

export function absenceHours(row, lessons) {
  return countAbsences(row, lessons) * HOURS_PER_ABSENCE;
}

export function recalcRow(row, lessons) {
  row.__sum = sumGrades(row, lessons);
  row.__absences = absenceHours(row, lessons);
  return row;
}

/**
 * Validates a raw grade input.
 * Returns { ok: true, value } (value may be null for an empty cell)
 * or { ok: false, message }.
 *
 * Production marks are doubles (e.g. 6.8), so both "." and "," are accepted
 * with up to two decimal places. Zero means "delete the mark" on the server,
 * so it is not a valid grade here; an empty cell is used instead.
 */
export function parseGrade(raw, max) {
  const text = String(raw ?? "").trim();

  if (text === "") {
    return { ok: true, value: null };
  }

  if (!GRADE_PATTERN.test(text)) {
    return {
      ok: false,
      message: "Оцінка має бути числом (до 2 знаків після коми)",
    };
  }

  const value = round2(Number(text.replace(",", ".")));

  if (value <= 0) {
    return { ok: false, message: "Оцінка має бути більшою за 0" };
  }
  if (value > max) {
    return {
      ok: false,
      message: `Оцінка не може перевищувати ${max}`,
    };
  }

  return { ok: true, value };
}
