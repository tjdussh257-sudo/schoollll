"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CourseRow } from "@/lib/courses";
import {
  CourseFilterState,
  filterCourses,
  normalizeCreditKey,
} from "@/lib/courseFilters";

export function CreditRatioChart({
  courses,
  filters,
}: {
  courses: CourseRow[];
  filters: CourseFilterState;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { items, totalCount } = useMemo(() => {
    const base = filterCourses(courses, filters, { ignoreCredit: true });
    const counts = new Map<string, Set<string>>();

    for (const row of base) {
      const key = normalizeCreditKey(row.학점);
      const code = row.학수번호 ? String(row.학수번호) : String(row.순번);
      let set = counts.get(key);
      if (!set) {
        set = new Set<string>();
        counts.set(key, set);
      }
      set.add(code);
    }

    const total = Array.from(counts.values()).reduce((acc, s) => acc + s.size, 0);
    const list = Array.from(counts.entries())
      .map(([key, set]) => ({
        key,
        label: key === "학점 미확인" ? "학점 미확인" : `${key}학점`,
        count: set.size,
        ratio: total > 0 ? (set.size / total) * 100 : 0,
      }))
      .sort((a, b) => {
        if (a.key === "학점 미확인") return 1;
        if (b.key === "학점 미확인") return -1;
        return Number(a.key) - Number(b.key);
      });

    return { items: list, totalCount: total };
  }, [courses, filters]);

  const maxCount = useMemo(
    () => items.reduce((m, i) => Math.max(m, i.count), 1),
    [items]
  );

  const toggleCredit = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (filters.credit === key) {
      params.delete("credit");
    } else {
      params.set("credit", key);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <section
      id="credit-ratio"
      className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          학점 구성 비율
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          분모: {totalCount.toLocaleString()}건 (학점 필터 제외 기준이므로 목록 건수와 다를 수 있음)
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500">데이터가 없습니다.</p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {items.map((item) => {
            const widthPct = Math.max(6, Math.round((item.count / maxCount) * 100));
            const isSelected = filters.credit === item.key;

            return (
              <div key={item.key} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleCredit(item.key)}
                  className={`w-20 shrink-0 text-left text-xs transition-colors ${
                    isSelected
                      ? "font-bold text-blue-700 dark:text-blue-300"
                      : "font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950"
                  }`}
                >
                  {item.label}
                </button>

                <button
                  type="button"
                  onClick={() => toggleCredit(item.key)}
                  className="relative flex-1 h-7 rounded-md bg-zinc-100 dark:bg-zinc-900 overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label={`${item.label} ${item.count}건 (${item.ratio.toFixed(1)}%)`}
                >
                  <div
                    className={`h-full rounded-md transition-all duration-300 ${
                      isSelected
                        ? "bg-emerald-600 dark:bg-emerald-500"
                        : "bg-emerald-500/80 hover:bg-emerald-600 dark:bg-emerald-600/80"
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                  <span className="absolute inset-y-0 right-2.5 flex items-center text-xs font-medium text-zinc-700 dark:text-zinc-200 tabular-nums">
                    {item.count.toLocaleString()}건 · {item.ratio.toFixed(1)}%
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
