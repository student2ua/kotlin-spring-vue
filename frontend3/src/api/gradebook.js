import http from "@/plugins/http";

const BASE = "/mark/rest/v199";

// Legacy endpoints return Kotlin `Pair` values. Depending on the Jackson
// configuration they are serialized either as [id, name] arrays or as
// { first, second } objects, so accept both shapes.
export function normalizeOptions(payload) {
  if (!Array.isArray(payload)) return [];

  return payload
    .map((item) => {
      if (Array.isArray(item)) {
        return { id: item[0], name: String(item[1] ?? "") };
      }
      return { id: item.first, name: String(item.second ?? "") };
    })
    .filter((item) => item.id !== undefined && item.id !== null);
}

function tableUrl(subjectId, lessonTypeId, groupId) {
  return (
    `${BASE}/subjects/${subjectId}/lessontypes/${lessonTypeId}` +
    `/psgs/${groupId}`
  );
}

export const gradebookApi = {
  async getSubjects() {
    const { data } = await http.get(`${BASE}/subjects`);
    return normalizeOptions(data);
  },

  async getLessonTypes(subjectId) {
    const { data } = await http.get(
      `${BASE}/subjects/${subjectId}/lessontypes`
    );
    return normalizeOptions(data);
  },

  async getGroups(subjectId, lessonTypeId) {
    const { data } = await http.get(
      `${BASE}/subjects/${subjectId}/lessontypes/${lessonTypeId}/psgs`
    );
    return normalizeOptions(data);
  },

  async getGradebook(subjectId, lessonTypeId, groupId) {
    const { data } = await http.get(
      `${tableUrl(subjectId, lessonTypeId, groupId)}/gradebook`
    );
    return data;
  },

  saveCell(subjectId, lessonTypeId, groupId, payload) {
    return http.post(
      `${tableUrl(subjectId, lessonTypeId, groupId)}/handsontable`,
      payload
    );
  },
};
