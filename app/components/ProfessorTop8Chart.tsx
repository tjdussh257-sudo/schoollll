"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProfessorRankItem } from "@/lib/courseFilters";

export function ProfessorTop8Chart({
  data,
  selectedProfessor,
}: {
  data: ProfessorRankItem[];
  selectedProfessor?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const maxCount = data.length > 0 ? data[0].courseCount : 1;
  const isSelectedInTop8 =
    Boolean(selectedProfessor) &&
    data.some((item) => item.professor === selectedProfessor);

  const toggleProfessor = (prof: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (selectedProfessor === prof) {
      params.delete("professor");
    } else {
      params.set("professor", prof);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <section
      id="professor-top8"
      className="scroll-mt-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            담당 교수별 강좌수 (Top 8)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            CSV 담당교수 표기 기준 · 막대를 클릭하면 해당 교수 강좌만 필터링됩니다.
          </p>
        </div>
      </div>

      {selectedProfessor && !isSelectedInTop8 && (
        <div className="mt-3 flex items-center justify-between rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 px-3 py-2 text-xs text-blue-800 dark:text-blue-200">
          <span>
            현재 선택된 교수: <strong>{selectedProfessor}</strong> (Top 8 외)
          </span>
          <button
            type="button"
            onClick={() => toggleProfessor(selectedProfessor)}
            className="font-medium underline hover:no-underline"
          >
            선택 해제
          </button>
        </div>
      )}

      {data.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          조건에 해당하는 담당 교수 데이터가 없습니다.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {data.map((item, idx) => {
            const widthPct = Math.max(8, Math.round((item.courseCount / maxCount) * 100));
            const isSelected = selectedProfessor === item.professor;

            return (
              <div key={item.professor} className="group relative flex items-center gap-3">
                <span className="w-5 text-right text-xs font-medium text-zinc-400 tabular-nums">
                  {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => toggleProfessor(item.professor)}
                  className={`w-28 sm:w-36 truncate text-left text-xs sm:text-sm transition-colors ${
                    isSelected
                      ? "font-bold text-blue-700 dark:text-blue-300"
                      : "font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                  title={item.professor}
                >
                  {item.professor}
                </button>

                <button
                  type="button"
                  onClick={() => toggleProfessor(item.professor)}
                  className="relative flex-1 h-7 rounded-md bg-zinc-100 dark:bg-zinc-900 overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label={`${item.professor} ${item.courseCount}강좌`}
                >
                  <div
                    className={`h-full rounded-md transition-all duration-300 flex items-center justify-end pr-2.5 ${
                      isSelected
                        ? "bg-blue-600 dark:bg-blue-500"
                        : "bg-blue-500/80 group-hover:bg-blue-600 dark:bg-blue-600/80 dark:group-hover:bg-blue-500"
                    }`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <span className="text-xs font-semibold text-white tabular-nums">
                      {item.courseCount}
                    </span>
                  </div>
                </button>

                {/* 툴팁: 교수명 · 강좌 수 · 기준 학기 */}
                <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-20 hidden group-hover:block whitespace-nowrap rounded-md bg-zinc-900 px-2.5 py-1 text-xs text-white shadow-md dark:bg-zinc-800">
                  {item.professor} · {item.courseCount}강좌 · 2026년 2학기
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
