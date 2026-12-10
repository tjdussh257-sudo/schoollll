import { createClient } from "@supabase/supabase-js";

export interface CourseRow {
  순번: number;
  학기: string | null;
  "대학(원)": string | null;
  "학과(부)": string | null;
  학년: string | null;
  이수구분: string | null;
  이수영역: string | null;
  학수번호: string | null;
  교과목명: string | null;
  "교과목명(영문)": string | null;
  담당교수: string | null;
  소속: string | null;
  강의실: string | null;
  "시간표(교시)": string | null;
  "시간표(시간)": string | null;
  교시유형: string | null;
  학점: number | null;
  시수: number | null;
  이론: number | null;
  실습: number | null;
  정원: number | null;
  수강: number | null;
  "수강(남)": number | null;
  "수강(여)": number | null;
  재수강: number | null;
  수업구분: string | null;
  수업유형: string | null;
  집중이수제: string | null;
  성적평가: string | null;
  원어강의: string | null;
}

export interface DashboardSummary {
  courseCount: number;
  departmentCount: number;
  totalCapacity: number;
  enrollmentRateText: string;
}

/**
 * Fetches all 2,277+ rows from `public.school` without PostgREST 1,000-row truncation.
 */
export async function fetchAllCourses(): Promise<CourseRow[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!
  );
  const pageSize = 1000;
  let from = 0;
  const allRows: CourseRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("school")
      .select("*")
      .order("순번", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("Failed to fetch school rows:", error.message);
      break;
    }

    if (!data || data.length === 0) break;
    allRows.push(...(data as CourseRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
}

/**
 * Computes summary metrics strictly following the aggregation rules:
 * - 개설 강좌 수: unique `학수번호` (string, preserving leading zeros)
 * - 개설 학과(부) 수: unique `대학(원)` + `학과(부)` combination
 * - 총 정원: sum of valid `정원`
 * - 정원 대비 수강률: sum(수강) / sum(정원) * 100 for rows with valid 정원 > 0 and valid 수강
 */
export function computeSummary(courses: CourseRow[]): DashboardSummary {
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
