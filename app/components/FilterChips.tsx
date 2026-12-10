"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, X } from "lucide-react";

const CHIP_LABELS: Record<string, string> = {
  q: "검색어",
  college: "대학(원)",
  department: "학과(부)",
  category: "이수구분",
  area: "이수영역",
  grade: "학년",
  professor: "담당교수",
  credit: "학점",
  foreign: "원어강의",
  classDivision: "수업구분",
  classType: "수업유형",
  intensive: "집중이수제",
  grading: "성적평가",
};

const CHIP_KEYS = Object.keys(CHIP_LABELS);

export function FilterChips() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeChips = CHIP_KEYS.map((key) => ({
    key,
    label: CHIP_LABELS[key],
    value: searchParams.get(key),
  })).filter((c): c is { key: string; label: string; value: string } => Boolean(c.value));

  if (activeChips.length === 0) return null;

  const removeChip = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    if (key === "college") params.delete("department");
    if (key === "category") params.delete("area");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const resetAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    CHIP_KEYS.forEach((k) => params.delete(k));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {activeChips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200"
        >
          <span className="text-zinc-500 dark:text-zinc-400">{chip.label}:</span>
          <span>{chip.value}</span>
          <button
            type="button"
            onClick={() => removeChip(chip.key)}
            className="rounded-full p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700"
            aria-label={`${chip.label} 조건 제거`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={resetAll}
        className="inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
      >
        <RotateCcw className="h-3 w-3" />
        전체 초기화
      </button>
    </div>
  );
}
