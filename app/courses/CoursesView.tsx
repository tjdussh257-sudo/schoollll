"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import type { CourseRow } from "@/lib/courses";
import { parseFilterState, filterCourses } from "@/lib/courseFilters";
import { Breadcrumb } from "../components/Breadcrumb";
import { CommonFilterBar } from "../components/CommonFilterBar";
import { FilterChips } from "../components/FilterChips";

const FILTER_LABELS: Record<string, string> = {
  department: "대학(원)·학과(부)별 필터",
  category: "이수구분·이수영역별 필터",
  grade: "대상 학년별 필터",
};

export default function CoursesView({ courses }: { courses: CourseRow[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeFilter = searchParams.get("filter");

  const filters = useMemo(() => parseFilterState(searchParams), [searchParams]);
  const filteredCourses = useMemo(
    () => filterCourses(courses, filters),
    [courses, filters]
  );

  const qs = searchParams.toString();

  const clearFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("filter");
    const nextQs = params.toString();
    router.push(`/courses${nextQs ? `?${nextQs}` : ""}`);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "홈", href: "/" },
          { label: "전체 교과목 대시보드", href: "/" },
          { label: "전체 강좌 목록" },
        ]}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            전체 강좌 목록
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            2026년 2학기 개설 교과목 (전체 {courses.length.toLocaleString()}건 중{" "}
            {filteredCourses.length.toLocaleString()}건)
          </p>
        </div>
      </div>

      {activeFilter && FILTER_LABELS[activeFilter] && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-blue-800 dark:text-blue-200">
              {FILTER_LABELS[activeFilter]} 열림
            </span>
            <button
              type="button"
              onClick={clearFilter}
              className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-300"
            >
              필터 닫기
            </button>
          </div>
        </div>
      )}

      <CommonFilterBar courses={courses} />
      <FilterChips />

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="py-2 pr-3 font-medium">학수번호</th>
              <th className="py-2 pr-3 font-medium">교과목명</th>
              <th className="py-2 pr-3 font-medium">대학(원)</th>
              <th className="py-2 pr-3 font-medium">학과(부)</th>
              <th className="py-2 pr-3 font-medium">이수구분</th>
              <th className="py-2 pr-3 font-medium">담당교수</th>
              <th className="py-2 pr-3 font-medium text-right">학점</th>
              <th className="py-2 font-medium text-right">수강/정원</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
            {filteredCourses.slice(0, 100).map((row) => (
              <tr key={row.순번} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                <td className="py-2 pr-3 font-mono text-zinc-600 dark:text-zinc-400">
                  {row.학수번호}
                </td>
                <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-100">
                  <Link
                    href={`/courses/${encodeURIComponent(row.학수번호 ?? "")}${qs ? `?${qs}` : ""}`}
                    className="hover:text-blue-600 hover:underline dark:hover:text-blue-400"
                  >
                    {row.교과목명}
                  </Link>
                </td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row["대학(원)"] || "-"}</td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row["학과(부)"] || "-"}</td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row.이수구분 || "-"}</td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row.담당교수 || "-"}</td>
                <td className="py-2 pr-3 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                  {row.학점 ?? "-"}
                </td>
                <td className="py-2 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                  {row.수강 ?? "-"} / {row.정원 ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCourses.length > 100 && (
          <p className="mt-3 text-xs text-zinc-400">
            상위 100건만 표시됩니다. 검색어나 필터로 범위를 좁혀주세요.
          </p>
        )}
      </div>
    </div>
  );
}
