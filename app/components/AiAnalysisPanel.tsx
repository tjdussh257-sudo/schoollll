"use client";

import { useState } from "react";
import { Sparkles, RotateCw, AlertTriangle } from "lucide-react";
import type { CourseRow, DashboardSummary } from "@/lib/courses";
import type { CourseFilterState } from "@/lib/courseFilters";
import { computeScopeMetrics } from "@/lib/analysisMetrics";

interface AnalysisSnapshot {
  signature: string;
  semester: string;
  scopeLabel: string;
  appliedFiltersText: string;
  courseCount: number;
  text: string;
}

function buildScopeAndFilters(filters: CourseFilterState): {
  scopeType: "all" | "college" | "department";
  scopeLabel: string;
  appliedFiltersText: string;
  hasNarrowingFilter: boolean;
  signature: string;
} {
  let scopeType: "all" | "college" | "department" = "all";
  let scopeLabel = "전체 대학(원)";

  if (filters.college && filters.department) {
    scopeType = "department";
    scopeLabel = `${filters.college} · ${filters.department}`;
  } else if (filters.college) {
    scopeType = "college";
    scopeLabel = filters.college;
  } else if (filters.department) {
    scopeType = "department";
    scopeLabel = `전체 대학(원) · ${filters.department}`;
  }

  const parts: string[] = [];
  if (filters.q) parts.push(`검색어: ${filters.q}`);
  if (filters.category) parts.push(`이수구분: ${filters.category}`);
  if (filters.area) parts.push(`이수영역: ${filters.area}`);
  if (filters.grade) parts.push(`학년: ${filters.grade}`);
  if (filters.professor) parts.push(`담당교수: ${filters.professor}`);
  if (filters.credit) parts.push(`학점: ${filters.credit}`);
  if (filters.foreign) parts.push(`원어강의: ${filters.foreign}`);
  if (filters.classDivision) parts.push(`수업구분: ${filters.classDivision}`);
  if (filters.classType) parts.push(`수업유형: ${filters.classType}`);
  if (filters.intensive) parts.push(`집중이수제: ${filters.intensive}`);
  if (filters.grading) parts.push(`성적평가: ${filters.grading}`);
  if (filters.overCapacity) parts.push("정원 초과 강좌만");
  if (filters.dayHour) parts.push(`시간대: ${filters.dayHour}시`);

  const hasNarrowingFilter = Boolean(
    filters.credit ||
      filters.foreign ||
      filters.professor ||
      filters.overCapacity ||
      filters.dayHour
  );

  return {
    scopeType,
    scopeLabel,
    appliedFiltersText: parts.length > 0 ? parts.join(", ") : "없음",
    hasNarrowingFilter,
    signature: JSON.stringify(filters),
  };
}

export function AiAnalysisPanel({
  allCourses,
  filteredCourses,
  summary,
  filters,
}: {
  allCourses: CourseRow[];
  filteredCourses: CourseRow[];
  summary: DashboardSummary;
  filters: CourseFilterState;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emptyMessage, setEmptyMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisSnapshot | null>(null);

  const currentMeta = buildScopeAndFilters(filters);
  const isStale = Boolean(result && result.signature !== currentMeta.signature);

  const runAnalysis = async () => {
    if (isLoading) return;

    if (filteredCourses.length === 0) {
      setEmptyMessage("선택한 조건에 해당하는 강좌가 없습니다.");
      setError(null);
      return;
    }

    setEmptyMessage(null);
    const snapshotMeta = buildScopeAndFilters(filters);
    const snapshotCount = summary.courseCount;

    const metrics = computeScopeMetrics(
      allCourses,
      filters,
      snapshotMeta.scopeType === "all" ? "college" : "department"
    );

    let comparisonLabel: string | null = null;
    let comparisonMetrics = null;

    if (snapshotMeta.scopeType === "college") {
      comparisonLabel = "전체 대학(원)";
      comparisonMetrics = computeScopeMetrics(
        allCourses,
        { ...filters, college: undefined, department: undefined },
        "college"
      );
    } else if (snapshotMeta.scopeType === "department" && filters.college) {
      comparisonLabel = `${filters.college} 전체 (해당 학과 포함)`;
      comparisonMetrics = computeScopeMetrics(
        allCourses,
        { ...filters, department: undefined },
        "department"
      );
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          semester: "2026년 2학기",
          scopeType: snapshotMeta.scopeType,
          scopeLabel: snapshotMeta.scopeLabel,
          appliedFiltersText: snapshotMeta.appliedFiltersText,
          hasNarrowingFilter: snapshotMeta.hasNarrowingFilter,
          metrics,
          comparisonLabel,
          comparisonMetrics,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "분석 요청에 실패했습니다.");
      }

      setResult({
        signature: snapshotMeta.signature,
        semester: "2026년 2학기",
        scopeLabel: snapshotMeta.scopeLabel,
        appliedFiltersText: snapshotMeta.appliedFiltersText,
        courseCount: snapshotCount,
        text: data.text,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            AI 강의 현황 분석 (Gemini 3.1 Flash-Lite)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            버튼을 누른 시점의 조회 조건과 계산 지표를 확정해 분석합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={runAnalysis}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {isLoading ? (
            <>
              <RotateCw className="h-3.5 w-3.5 animate-spin" />
              분석 중…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              AI 강의 분석
            </>
          )}
        </button>
      </div>

      {emptyMessage && (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 text-xs text-zinc-600 dark:text-zinc-300">
          {emptyMessage}
        </div>
      )}

      {error && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={runAnalysis}
            disabled={isLoading}
            className="inline-flex items-center gap-1 rounded-md border border-red-300 dark:border-red-800 bg-white dark:bg-zinc-900 px-2.5 py-1 font-medium hover:bg-red-100 dark:hover:bg-red-900/40 shrink-0"
          >
            <RotateCw className="h-3 w-3" />
            재시도
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-4">
          {isStale && (
            <div className="flex items-center gap-2 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                현재 조회 조건이 변경되어 <strong>이전 조건</strong>으로 실행된 분석 결과입니다.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">기준 학기: </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">{result.semester}</span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">분석 범위: </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">{result.scopeLabel}</span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">적용 필터: </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">{result.appliedFiltersText}</span>
            </div>
            <div>
              <span className="text-zinc-500 dark:text-zinc-400">조회 강좌 수: </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">{result.courseCount.toLocaleString()}건</span>
            </div>
          </div>

          <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
            {result.text}
          </div>
        </div>
      )}
    </section>
  );
}
