import type { CourseRow } from "./courses";
import {
  CourseFilterState,
  filterCourses,
  computeClientSummary,
  computeProfessorTop8,
  normalizeCreditKey,
  normalizeForeignCode,
  parseScheduleSlots,
} from "./courseFilters";

export interface DistItem {
  name: string;
  count: number;
  ratio: number;
}

export interface ScopeMetrics {
  courseCount: number;
  departmentCount: number;
  totalCapacity: number;
  enrollmentRateText: string;
  overCapacityCount: number;
  foreignYCount: number;
  foreignYRatio: number;
  foreignNCount: number;
  foreignUnknownCount: number;
  categoryDist: DistItem[];
  areaDist: DistItem[];
  classTypeDist: DistItem[];
  creditDist: DistItem[];
  professorTop8: Array<{ professor: string; courseCount: number }>;
  scheduleConfirmedCount: number;
  scheduleUnconfirmedCount: number;
  subGroupTop: DistItem[];
}

function buildDist(
  courses: CourseRow[],
  getter: (row: CourseRow) => string,
  total: number,
  limit = 10
): DistItem[] {
  const map = new Map<string, Set<string>>();
  for (const row of courses) {
    const key = getter(row);
    const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
    if (!map.has(key)) map.set(key, new Set());
    map.get(key)!.add(code);
  }
  return Array.from(map.entries())
    .map(([name, set]) => ({
      name,
      count: set.size,
      ratio: total > 0 ? Number(((set.size / total) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function computeScopeMetrics(
  allCourses: CourseRow[],
  filters: CourseFilterState,
  subGroupMode: "college" | "department"
): ScopeMetrics {
  const filtered = filterCourses(allCourses, filters);
  const summary = computeClientSummary(filtered);
  const total = summary.courseCount;

  let overCapacityCount = 0;
  let foreignYCount = 0;
  let foreignNCount = 0;
  let foreignUnknownCount = 0;
  let scheduleConfirmedCount = 0;
  let scheduleUnconfirmedCount = 0;

  const seenCodes = new Set<string>();
  for (const row of filtered) {
    const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
    if (seenCodes.has(code)) continue;
    seenCodes.add(code);

    if (
      typeof row.정원 === "number" &&
      typeof row.수강 === "number" &&
      row.정원 > 0 &&
      row.수강 > row.정원
    ) {
      overCapacityCount++;
    }

    const fCode = normalizeForeignCode(row.원어강의);
    if (fCode === "Y") foreignYCount++;
    else if (fCode === "N") foreignNCount++;
    else foreignUnknownCount++;

    const { isUnconfirmed } = parseScheduleSlots(row["시간표(시간)"]);
    if (isUnconfirmed) scheduleUnconfirmedCount++;
    else scheduleConfirmedCount++;
  }

  return {
    courseCount: total,
    departmentCount: summary.departmentCount,
    totalCapacity: summary.totalCapacity,
    enrollmentRateText: summary.enrollmentRateText,
    overCapacityCount,
    foreignYCount,
    foreignYRatio: total > 0 ? Number(((foreignYCount / total) * 100).toFixed(1)) : 0,
    foreignNCount,
    foreignUnknownCount,
    categoryDist: buildDist(filtered, (r) => (r.이수구분 ?? "미지정").trim() || "미지정", total),
    areaDist: buildDist(filtered, (r) => (r.이수영역 ?? "미지정").trim() || "미지정", total, 8),
    classTypeDist: buildDist(filtered, (r) => (r.수업유형 ?? "미지정").trim() || "미지정", total),
    creditDist: buildDist(filtered, (r) => {
      const k = normalizeCreditKey(r.학점);
      return k === "학점 미확인" ? k : `${k}학점`;
    }, total, 15),
    professorTop8: computeProfessorTop8(allCourses, filters),
    scheduleConfirmedCount,
    scheduleUnconfirmedCount,
    subGroupTop: buildDist(
      filtered,
      (r) =>
        subGroupMode === "college"
          ? (r["대학(원)"] ?? "미지정").trim() || "미지정"
          : (r["학과(부)"] ?? "미지정").trim() || "미지정",
      total,
      10
    ),
  };
}
