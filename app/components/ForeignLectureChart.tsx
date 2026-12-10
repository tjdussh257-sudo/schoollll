"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CourseRow } from "@/lib/courses";
import {
  CourseFilterState,
  filterCourses,
  normalizeForeignCode,
} from "@/lib/courseFilters";

const FOREIGN_META: Record<
  "Y" | "N" | "미확인",
  { label: string; color: string }
> = {
  Y: { label: "원어강의", color: "#2563eb" },
  N: { label: "비원어강의", color: "#94a3b8" },
  미확인: { label: "미확인", color: "#f59e0b" },
};

export function ForeignLectureChart({
  courses,
  filters,
}: {
  courses: CourseRow[];
  filters: CourseFilterState;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { slices, totalCount, foreignRateText } = useMemo(() => {
    const base = filterCourses(courses, filters, { ignoreForeign: true });
    const buckets: Record<"Y" | "N" | "미확인", Set<string>> = {
      Y: new Set(),
      N: new Set(),
      미확인: new Set(),
    };

    for (const row of base) {
      const code = normalizeForeignCode(row.원어강의);
      const id = row.학수번호 ? String(row.학수번호) : String(row.순번);
      buckets[code].add(id);
    }

    const total = buckets.Y.size + buckets.N.size + buckets.미확인.size;
    const order: Array<"Y" | "N" | "미확인"> = ["Y", "N", "미확인"];
    const list = order
      .map((key) => ({
        key,
        label: FOREIGN_META[key].label,
        color: FOREIGN_META[key].color,
        count: buckets[key].size,
        ratio: total > 0 ? (buckets[key].size / total) * 100 : 0,
      }))
      .filter((s) => s.count > 0);

    const yRate = total > 0 ? `${((buckets.Y.size / total) * 100).toFixed(1)}%` : "0.0%";

    return { slices: list, totalCount: total, foreignRateText: yRate };
  }, [courses, filters]);

  const toggleForeign = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (filters.foreign === key) {
      params.delete("foreign");
    } else {
      params.set("foreign", key);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <section
      id="foreign-lecture"
      className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          원어강의 비율
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          분모: {totalCount.toLocaleString()}건 (원어강의 필터 제외 기준이므로 목록 건수와 다를 수 있음)
        </p>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
        {/* 도넛 차트 */}
        <div className="relative h-40 w-40 shrink-0">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            {slices.map((slice) => {
              const dashLength = (slice.ratio / 100) * circumference;
              const dashOffset = -((cumulativePct / 100) * circumference);
              cumulativePct += slice.ratio;
              const isSelected = filters.foreign === slice.key;

              return (
                <circle
                  key={slice.key}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isSelected ? 22 : 18}
                  strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                  strokeDashoffset={dashOffset}
                  className="cursor-pointer transition-all duration-200 hover:opacity-85 focus:outline-none"
                  tabIndex={0}
                  role="button"
                  aria-label={`${slice.label} ${slice.count}건 (${slice.ratio.toFixed(1)}%)`}
                  onClick={() => toggleForeign(slice.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleForeign(slice.key);
                    }
                  }}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              원어강의 비율
            </span>
            <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {foreignRateText}
            </span>
            <span className="text-[10px] text-zinc-400 tabular-nums">
              총 {totalCount.toLocaleString()}건
            </span>
          </div>
        </div>

        {/* 범례 */}
        <div className="flex-1 w-full space-y-2">
          {slices.map((slice) => {
            const isSelected = filters.foreign === slice.key;
            return (
              <button
                key={slice.key}
                type="button"
                onClick={() => toggleForeign(slice.key)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/70 font-semibold text-blue-800 dark:bg-blue-950/40 dark:text-blue-200"
                    : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span>{slice.label}</span>
                </span>
                <span className="tabular-nums">
                  {slice.count.toLocaleString()}건 ({slice.ratio.toFixed(1)}%)
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
