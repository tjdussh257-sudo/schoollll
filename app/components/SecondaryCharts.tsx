"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CourseRow } from "@/lib/courses";
import { CourseFilterState, parseScheduleSlots } from "@/lib/courseFilters";

const DAYS = ["월", "화", "수", "목", "금", "토"];
const HOURS = Array.from({ length: 13 }, (_, i) => i + 9); // 09 ~ 21

export function SecondaryCharts({
  filteredCourses,
  filters,
}: {
  filteredCourses: CourseRow[];
  filters: CourseFilterState;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [classMode, setClassMode] = useState<"수업구분" | "수업유형">("수업구분");

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    });
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // 1. 대학(원)·학과(부)별 강좌 수
  const deptData = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const row of filteredCourses) {
      const key = filters.college
        ? (row["학과(부)"] ?? "미지정").trim() || "미지정"
        : (row["대학(원)"] ?? "미지정").trim() || "미지정";
      const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(code);
    }
    return Array.from(map.entries())
      .map(([name, set]) => ({ name, count: set.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredCourses, filters.college]);

  // 2. 이수구분·이수영역별 강좌 수
  const categoryData = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const row of filteredCourses) {
      const key = filters.category
        ? (row.이수영역 ?? "미지정").trim() || "미지정"
        : (row.이수구분 ?? "미지정").trim() || "미지정";
      const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(code);
    }
    return Array.from(map.entries())
      .map(([name, set]) => ({ name, count: set.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredCourses, filters.category]);

  // 3. 요일·시간대별 강좌 분포 (히트맵)
  const { heatmapCounts, maxHeat, unconfirmedCount } = useMemo(() => {
    const cellSets = new Map<string, Set<string>>();
    const unconfirmedSet = new Set<string>();

    for (const row of filteredCourses) {
      const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
      const { slots, isUnconfirmed } = parseScheduleSlots(row["시간표(시간)"]);
      if (isUnconfirmed) {
        unconfirmedSet.add(code);
        continue;
      }
      for (const s of slots) {
        const key = `${s.day}-${s.hour}`;
        if (!cellSets.has(key)) cellSets.set(key, new Set());
        cellSets.get(key)!.add(code);
      }
    }

    const counts = new Map<string, number>();
    let maxVal = 1;
    for (const [k, set] of cellSets.entries()) {
      counts.set(k, set.size);
      if (set.size > maxVal) maxVal = set.size;
    }

    return {
      heatmapCounts: counts,
      maxHeat: maxVal,
      unconfirmedCount: unconfirmedSet.size,
    };
  }, [filteredCourses]);

  // 4. 수업구분·수업유형별 현황
  const classTypeData = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const row of filteredCourses) {
      const raw = classMode === "수업구분" ? row.수업구분 : row.수업유형;
      const key = (raw ?? "미지정").trim() || "미지정";
      const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(code);
    }
    return Array.from(map.entries())
      .map(([name, set]) => ({ name, count: set.size }))
      .sort((a, b) => b.count - a.count);
  }, [filteredCourses, classMode]);

  // 5. 정원 대비 수강 현황 (산점도)
  const { scatterPoints, maxAxis } = useMemo(() => {
    const pts: Array<{ id: string; name: string; cap: number; enr: number }> = [];
    let maxVal = 50;
    for (const row of filteredCourses) {
      if (
        typeof row.정원 === "number" &&
        typeof row.수강 === "number" &&
        row.정원 > 0
      ) {
        pts.push({
          id: row.학수번호 ? String(row.학수번호) : String(row.순번),
          name: row.교과목명 || row.학수번호 || "강좌",
          cap: row.정원,
          enr: row.수강,
        });
        if (row.정원 > maxVal) maxVal = row.정원;
        if (row.수강 > maxVal) maxVal = row.수강;
      }
    }
    return { scatterPoints: pts.slice(0, 400), maxAxis: maxVal };
  }, [filteredCourses]);

  const qs = searchParams.toString();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. 대학(원)·학과(부)별 강좌 수 */}
      <section
        id="college-summary"
        className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {filters.college ? `${filters.college} 학과(부)별 강좌 수` : "대학(원)별 강좌 수"}
          </h2>
          {filters.college && (
            <button
              type="button"
              onClick={() => updateParams({ college: null, department: null })}
              className="text-xs text-blue-600 hover:underline dark:text-blue-400"
            >
              대학 전체로
            </button>
          )}
        </div>
        <div className="mt-4 space-y-2">
          {deptData.map((item) => {
            const max = deptData[0]?.count || 1;
            const pct = Math.max(8, Math.round((item.count / max) * 100));
            const isSelected = filters.college
              ? filters.department === item.name
              : false;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  if (!filters.college) {
                    updateParams({ college: item.name, department: null });
                  } else {
                    updateParams({
                      department: filters.department === item.name ? null : item.name,
                    });
                  }
                }}
                className="flex w-full items-center gap-2 text-left text-xs group"
              >
                <span className={`w-28 truncate ${isSelected ? "font-bold text-blue-600" : "text-zinc-700 dark:text-zinc-300"}`}>
                  {item.name}
                </span>
                <div className="flex-1 h-5 rounded bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full rounded ${isSelected ? "bg-blue-600" : "bg-indigo-500/80 group-hover:bg-indigo-600"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right tabular-nums text-zinc-500">{item.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 이수구분·이수영역별 강좌 수 */}
      <section
        id="category-enrollment"
        className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {filters.category ? `${filters.category} 이수영역별 강좌 수` : "이수구분별 강좌 수"}
          </h2>
          {filters.category && (
            <button
              type="button"
              onClick={() => updateParams({ category: null, area: null })}
              className="text-xs text-blue-600 hover:underline dark:text-blue-400"
            >
              이수구분 전체로
            </button>
          )}
        </div>
        <div className="mt-4 space-y-2">
          {categoryData.map((item) => {
            const max = categoryData[0]?.count || 1;
            const pct = Math.max(8, Math.round((item.count / max) * 100));
            const isSelected = filters.category ? filters.area === item.name : false;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  if (!filters.category) {
                    updateParams({ category: item.name, area: null });
                  } else {
                    updateParams({
                      area: filters.area === item.name ? null : item.name,
                    });
                  }
                }}
                className="flex w-full items-center gap-2 text-left text-xs group"
              >
                <span className={`w-28 truncate ${isSelected ? "font-bold text-blue-600" : "text-zinc-700 dark:text-zinc-300"}`}>
                  {item.name}
                </span>
                <div className="flex-1 h-5 rounded bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full rounded ${isSelected ? "bg-blue-600" : "bg-teal-500/80 group-hover:bg-teal-600"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right tabular-nums text-zinc-500">{item.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 수업구분·수업유형별 현황 */}
      <section
        id="class-type"
        className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs lg:col-span-2"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            수업구분·수업유형별 현황
          </h2>
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 text-xs">
            {(["수업구분", "수업유형"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setClassMode(mode)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  classMode === mode
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-medium"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {classTypeData.map((item) => {
            const max = classTypeData[0]?.count || 1;
            const pct = Math.max(8, Math.round((item.count / max) * 100));
            const paramKey = classMode === "수업구분" ? "classDivision" : "classType";
            const currentVal = classMode === "수업구분" ? filters.classDivision : filters.classType;
            const isSelected = currentVal === item.name;

            return (
              <button
                key={item.name}
                type="button"
                onClick={() =>
                  updateParams({ [paramKey]: isSelected ? null : item.name })
                }
                className="flex w-full items-center gap-2 text-left text-xs group"
              >
                <span className={`w-28 truncate ${isSelected ? "font-bold text-blue-600" : "text-zinc-700 dark:text-zinc-300"}`}>
                  {item.name}
                </span>
                <div className="flex-1 h-5 rounded bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full rounded ${isSelected ? "bg-blue-600" : "bg-amber-500/80 group-hover:bg-amber-600"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right tabular-nums text-zinc-500">{item.count}</span>
              </button>
            );
          })}
        </div>
      </section>

    </div>
  );
}
