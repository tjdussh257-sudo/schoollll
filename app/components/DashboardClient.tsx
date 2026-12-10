"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CourseRow } from "@/lib/courses";
import {
  parseFilterState,
  filterCourses,
  computeClientSummary,
  computeProfessorTop8,
} from "@/lib/courseFilters";
import { Breadcrumb } from "./Breadcrumb";
import { CommonFilterBar } from "./CommonFilterBar";
import { FilterChips } from "./FilterChips";
import { ProfessorTop8Chart } from "./ProfessorTop8Chart";
import { CreditRatioChart } from "./CreditRatioChart";
import { ForeignLectureChart } from "./ForeignLectureChart";
import { SecondaryCharts } from "./SecondaryCharts";
import { AiAnalysisPanel } from "./AiAnalysisPanel";

const SECONDARY_CHARTS = [
  { id: "schedule-dist", title: "요일·시간대별 강좌 분포" },
  { id: "class-type", title: "수업구분·수업유형별 현황" },
  { id: "enrollment-status", title: "정원 대비 수강 현황" },
  { id: "teaching-method", title: "수업방법 유형 분포" },
  { id: "category-enrollment", title: "이수구분별 강좌 수/수강 인원" },
  { id: "avg-enrollment-rate", title: "평균 수강률" },
  { id: "college-summary", title: "대학별 강좌 분석 요약" },
  { id: "hourly-courses", title: "시간 별 강좌 수" },
  { id: "daily-courses", title: "요일별 수업 강좌 수" },
];

export function DashboardClient({ courses }: { courses: CourseRow[] }) {
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilterState(searchParams), [searchParams]);

  const filteredCourses = useMemo(
    () => filterCourses(courses, filters),
    [courses, filters]
  );

  const summary = useMemo(
    () => computeClientSummary(filteredCourses),
    [filteredCourses]
  );

  const professorTop8 = useMemo(
    () => computeProfessorTop8(courses, filters),
    [courses, filters]
  );

  const qs = searchParams.toString();

  const summaryCards = [
    {
      label: "개설 강좌 수",
      value: `${summary.courseCount.toLocaleString()}건`,
      sub: "고유 학수번호 기준",
    },
    {
      label: "개설 학과(부) 수",
      value: `${summary.departmentCount.toLocaleString()}개`,
      sub: "대학(원)·학과(부) 조합",
    },
    {
      label: "총 정원",
      value: `${summary.totalCapacity.toLocaleString()}명`,
      sub: "유효 정원 합계",
    },
    {
      label: "정원 대비 수강률",
      value: summary.enrollmentRateText,
      sub: "수강 합계 ÷ 정원 합계",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. 브레드크럼 */}
      <Breadcrumb
        items={[
          { label: "홈", href: "/" },
          { label: "전체 교과목 대시보드" },
        ]}
      />

      {/* 2. 제목·기준 학기 */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          전체 교과목 대시보드
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          기준 학기:{" "}
          <span className="font-medium text-zinc-700 dark:text-zinc-200">
            2026년 2학기
          </span>{" "}
          (전체 {courses.length.toLocaleString()}행 중{" "}
          {filteredCourses.length.toLocaleString()}행 표시)
        </p>
      </div>

      {/* 3. 공통 필터 */}
      <CommonFilterBar courses={courses} />
      <FilterChips />

      {/* 4. 요약 카드 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card, idx) => {
          const accents = [
            "border-l-4 border-l-blue-600 bg-gradient-to-br from-white to-blue-50/40 dark:from-zinc-950 dark:to-blue-950/20",
            "border-l-4 border-l-indigo-600 bg-gradient-to-br from-white to-indigo-50/40 dark:from-zinc-950 dark:to-indigo-950/20",
            "border-l-4 border-l-emerald-600 bg-gradient-to-br from-white to-emerald-50/40 dark:from-zinc-950 dark:to-emerald-950/20",
            "border-l-4 border-l-amber-500 bg-gradient-to-br from-white to-amber-50/40 dark:from-zinc-950 dark:to-amber-950/20",
          ];
          return (
            <div
              key={card.label}
              className={`rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs ${accents[idx % accents.length]}`}
            >
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                {card.sub}
              </p>
            </div>
          );
        })}
      </section>

      {/* AI 강의 현황 분석 */}
      <AiAnalysisPanel
        allCourses={courses}
        filteredCourses={filteredCourses}
        summary={summary}
        filters={filters}
      />

      {/* 5. 교수별 Top 8 */}
      <ProfessorTop8Chart
        data={professorTop8}
        selectedProfessor={filters.professor}
      />

      {/* 6. 학점 구성 비율 · 원어강의 비율 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CreditRatioChart courses={courses} filters={filters} />
        <ForeignLectureChart courses={courses} filters={filters} />
      </div>

      {/* 7. 보조 그래프 */}
      <SecondaryCharts filteredCourses={filteredCourses} filters={filters} />

      {/* 8. 강좌 목록 */}
      <section
        id="course-detail-info"
        className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            상세 강좌 정보
          </h2>
          <Link
            href={qs ? `/courses?${qs}` : "/courses"}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            전체 강좌 목록 보기 →
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2 pr-3 font-medium">학수번호</th>
                <th className="py-2 pr-3 font-medium">교과목명</th>
                <th className="py-2 pr-3 font-medium">담당교수</th>
                <th className="py-2 pr-3 font-medium">학과(부)</th>
                <th className="py-2 pr-3 font-medium text-right">학점</th>
                <th className="py-2 font-medium text-right">수강/정원</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
              {filteredCourses.slice(0, 10).map((row) => (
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
                  <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row.담당교수 || "-"}</td>
                  <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">{row["학과(부)"] || "-"}</td>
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
        </div>
      </section>
    </div>
  );
}
