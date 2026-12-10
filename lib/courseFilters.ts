import type { CourseRow, DashboardSummary } from "./courses";

export interface CourseFilterState {
  q?: string;
  college?: string;
  department?: string;
  category?: string;
  area?: string;
  grade?: string;
  professor?: string;
  credit?: string;
  foreign?: string;
  classDivision?: string;
  classType?: string;
  intensive?: string;
  grading?: string;
  overCapacity?: boolean;
  dayHour?: string;
}

const EXCLUDED_PROFESSORS = new Set(["교육혁신본부", "OCU"]);

export function parseFilterState(sp: URLSearchParams): CourseFilterState {
  return {
    q: sp.get("q") || undefined,
    college: sp.get("college") || undefined,
    department: sp.get("department") || undefined,
    category: sp.get("category") || undefined,
    area: sp.get("area") || undefined,
    grade: sp.get("grade") || undefined,
    professor: sp.get("professor") || undefined,
    credit: sp.get("credit") || undefined,
    foreign: sp.get("foreign") || undefined,
    classDivision: sp.get("classDivision") || undefined,
    classType: sp.get("classType") || undefined,
    intensive: sp.get("intensive") || undefined,
    grading: sp.get("grading") || undefined,
    overCapacity: sp.get("overCapacity") === "1",
    dayHour: sp.get("dayHour") || undefined,
  };
}

export function normalizeForeignCode(val: string | null | undefined): "Y" | "N" | "미확인" {
  const trimmed = (val ?? "").trim().toUpperCase();
  if (trimmed === "Y") return "Y";
  if (trimmed === "N") return "N";
  return "미확인";
}

export function normalizeCreditKey(val: number | null | undefined): string {
  if (typeof val === "number" && !Number.isNaN(val)) {
    return String(val);
  }
  return "학점 미확인";
}

const DAY_CHARS = ["월", "화", "수", "목", "금", "토"] as const;

export function parseScheduleSlots(schedule: string | null | undefined): {
  slots: Array<{ day: string; hour: number }>;
  isUnconfirmed: boolean;
} {
  const raw = (schedule ?? "").trim();
  if (!raw) return { slots: [], isUnconfirmed: true };

  // Placeholder times like 00:00~00:00 or 00:00-00:00
  if (/^00:00\s*[~-]\s*00:00$/.test(raw)) {
    return { slots: [], isUnconfirmed: true };
  }

  const slotSet = new Set<string>();
  const slots: Array<{ day: string; hour: number }> = [];
  // Match patterns like "월 09:00~10:30" or "화목 13:00-14:15"
  const regex = /([월화수목금토]+)\s*(\d{1,2}):(\d{2})\s*[~-]\s*(\d{1,2}):(\d{2})/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    const days = match[1].split("");
    const startH = parseInt(match[2], 10);
    const endH = parseInt(match[4], 10);
    const endM = parseInt(match[5], 10);
    const lastHour = endM > 0 ? endH : endH - 1;

    if (startH === 0 && endH === 0) continue;

    for (const d of days) {
      if (!DAY_CHARS.includes(d as (typeof DAY_CHARS)[number])) continue;
      for (let h = startH; h <= lastHour; h++) {
        if (h >= 8 && h <= 22) {
          const key = `${d}-${h}`;
          if (!slotSet.has(key)) {
            slotSet.add(key);
            slots.push({ day: d, hour: h });
          }
        }
      }
    }
  }

  return { slots, isUnconfirmed: slots.length === 0 };
}

export function filterCourses(
  courses: CourseRow[],
  filters: CourseFilterState,
  options?: {
    ignoreProfessor?: boolean;
    ignoreCredit?: boolean;
    ignoreForeign?: boolean;
  }
): CourseRow[] {
  const qLower = filters.q?.trim().toLowerCase();

  return courses.filter((row) => {
    if (qLower) {
      const name = (row.교과목명 ?? "").toLowerCase();
      const engName = (row["교과목명(영문)"] ?? "").toLowerCase();
      const code = (row.학수번호 ?? "").toLowerCase();
      if (!name.includes(qLower) && !engName.includes(qLower) && !code.includes(qLower)) {
        return false;
      }
    }

    if (filters.college && (row["대학(원)"] ?? "").trim() !== filters.college) return false;
    if (filters.department && (row["학과(부)"] ?? "").trim() !== filters.department) return false;
    if (filters.category && (row.이수구분 ?? "").trim() !== filters.category) return false;
    if (filters.area && (row.이수영역 ?? "").trim() !== filters.area) return false;
    if (filters.grade && (row.학년 ?? "").trim() !== filters.grade) return false;
    if (!options?.ignoreProfessor && filters.professor) {
      if ((row.담당교수 ?? "").trim() !== filters.professor) return false;
    }
    if (!options?.ignoreCredit && filters.credit) {
      if (normalizeCreditKey(row.학점) !== filters.credit) return false;
    }
    if (!options?.ignoreForeign && filters.foreign) {
      if (normalizeForeignCode(row.원어강의) !== filters.foreign) return false;
    }
    if (filters.classDivision && (row.수업구분 ?? "").trim() !== filters.classDivision) return false;
    if (filters.classType && (row.수업유형 ?? "").trim() !== filters.classType) return false;
    if (filters.intensive && (row.집중이수제 ?? "").trim() !== filters.intensive) return false;
    if (filters.grading && (row.성적평가 ?? "").trim() !== filters.grading) return false;
    if (filters.overCapacity) {
      if (
        typeof row.정원 !== "number" ||
        typeof row.수강 !== "number" ||
        row.정원 <= 0 ||
        row.수강 <= row.정원
      ) {
        return false;
      }
    }
    if (filters.dayHour) {
      const { slots } = parseScheduleSlots(row["시간표(시간)"]);
      const hasSlot = slots.some((s) => `${s.day}-${s.hour}` === filters.dayHour);
      if (!hasSlot) return false;
    }

    return true;
  });
}

export function computeClientSummary(courses: CourseRow[]): DashboardSummary {
  const uniqueCourseCodes = new Set<string>();
  const uniqueDepartments = new Set<string>();
  let totalCapacity = 0;
  let validCapacitySum = 0;
  let validEnrollmentSum = 0;
  let hasValidRateTarget = false;

  for (const row of courses) {
    if (row.학수번호 !== null && row.학수번호 !== "") {
      uniqueCourseCodes.add(String(row.학수번호));
    }

    const college = row["대학(원)"]?.trim() ?? "";
    const dept = row["학과(부)"]?.trim() ?? "";
    if (college || dept) {
      uniqueDepartments.add(`${college}::${dept}`);
    }

    if (typeof row.정원 === "number" && !Number.isNaN(row.정원)) {
      totalCapacity += row.정원;
      if (
        row.정원 > 0 &&
        typeof row.수강 === "number" &&
        !Number.isNaN(row.수강)
      ) {
        validCapacitySum += row.정원;
        validEnrollmentSum += row.수강;
        hasValidRateTarget = true;
      }
    }
  }

  const enrollmentRateText =
    hasValidRateTarget && validCapacitySum > 0
      ? `${((validEnrollmentSum / validCapacitySum) * 100).toFixed(1)}%`
      : "집계 불가";

  return {
    courseCount: uniqueCourseCodes.size,
    departmentCount: uniqueDepartments.size,
    totalCapacity,
    enrollmentRateText,
  };
}

export interface ProfessorRankItem {
  professor: string;
  courseCount: number;
}

export function computeProfessorTop8(
  courses: CourseRow[],
  filters: CourseFilterState
): ProfessorRankItem[] {
  // Rank using all filters EXCEPT professor itself
  const baseCourses = filterCourses(courses, filters, { ignoreProfessor: true });
  const profCourses = new Map<string, Set<string>>();

  for (const row of baseCourses) {
    const prof = (row.담당교수 ?? "").trim();
    if (!prof || EXCLUDED_PROFESSORS.has(prof)) continue;
    const code = row.학수번호 ? String(row.학수번호) : "";
    if (!code) continue;

    let set = profCourses.get(prof);
    if (!set) {
      set = new Set<string>();
      profCourses.set(prof, set);
    }
    set.add(code);
  }

  return Array.from(profCourses.entries())
    .map(([professor, codes]) => ({
      professor,
      courseCount: codes.size,
    }))
    .sort((a, b) => {
      if (b.courseCount !== a.courseCount) {
        return b.courseCount - a.courseCount;
      }
      return a.professor.localeCompare(b.professor, "ko");
    })
    .slice(0, 8);
}

export function uniqueSortedValues(
  courses: CourseRow[],
  getter: (row: CourseRow) => string | number | null | undefined
): string[] {
  const set = new Set<string>();
  for (const row of courses) {
    const val = getter(row);
    if (val !== null && val !== undefined) {
      const str = String(val).trim();
      if (str !== "") set.add(str);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "ko"));
}
