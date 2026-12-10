"use client";

import { useState, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import type { CourseRow } from "@/lib/courses";
import { uniqueSortedValues } from "@/lib/courseFilters";

export function CommonFilterBar({ courses }: { courses: CourseRow[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [showDetail, setShowDetail] = useState(false);

  const q = searchParams.get("q") ?? "";
  const college = searchParams.get("college") ?? "";
  const department = searchParams.get("department") ?? "";
  const category = searchParams.get("category") ?? "";
  const area = searchParams.get("area") ?? "";
  const grade = searchParams.get("grade") ?? "";
  const professor = searchParams.get("professor") ?? "";
  const credit = searchParams.get("credit") ?? "";
  const foreign = searchParams.get("foreign") ?? "";
  const classDivision = searchParams.get("classDivision") ?? "";
  const classType = searchParams.get("classType") ?? "";
  const intensive = searchParams.get("intensive") ?? "";
  const grading = searchParams.get("grading") ?? "";

  const colleges = useMemo(() => uniqueSortedValues(courses, (r) => r["대학(원)"]), [courses]);
  const departments = useMemo(() => {
    const base = college
      ? courses.filter((r) => (r["대학(원)"] ?? "").trim() === college)
      : courses;
    return uniqueSortedValues(base, (r) => r["학과(부)"]);
  }, [courses, college]);

  const categories = useMemo(() => uniqueSortedValues(courses, (r) => r.이수구분), [courses]);
  const areas = useMemo(() => {
    const base = category
      ? courses.filter((r) => (r.이수구분 ?? "").trim() === category)
      : courses;
    return uniqueSortedValues(base, (r) => r.이수영역);
  }, [courses, category]);

  const grades = useMemo(() => uniqueSortedValues(courses, (r) => r.학년), [courses]);
  const professors = useMemo(() => uniqueSortedValues(courses, (r) => r.담당교수), [courses]);
  const credits = useMemo(
    () => uniqueSortedValues(courses, (r) => r.학점).sort((a, b) => Number(a) - Number(b)),
    [courses]
  );
  const foreigns = useMemo(() => uniqueSortedValues(courses, (r) => r.원어강의), [courses]);
  const classDivisions = useMemo(() => uniqueSortedValues(courses, (r) => r.수업구분), [courses]);
  const classTypes = useMemo(() => uniqueSortedValues(courses, (r) => r.수업유형), [courses]);
  const intensives = useMemo(() => uniqueSortedValues(courses, (r) => r.집중이수제), [courses]);
  const gradings = useMemo(() => uniqueSortedValues(courses, (r) => r.성적평가), [courses]);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    if (key === "college") {
      const nextDepts = value
        ? uniqueSortedValues(
            courses.filter((r) => (r["대학(원)"] ?? "").trim() === value),
            (r) => r["학과(부)"]
          )
        : uniqueSortedValues(courses, (r) => r["학과(부)"]);
      if (department && !nextDepts.includes(department)) {
        params.delete("department");
      }
    }

    if (key === "category") {
      const nextAreas = value
        ? uniqueSortedValues(
            courses.filter((r) => (r.이수구분 ?? "").trim() === value),
            (r) => r.이수영역
          )
        : uniqueSortedValues(courses, (r) => r.이수영역);
      if (area && !nextAreas.includes(area)) {
        params.delete("area");
      }
    }

    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const resetAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    [
      "q",
      "college",
      "department",
      "category",
      "area",
      "grade",
      "professor",
      "credit",
      "foreign",
      "classDivision",
      "classType",
      "intensive",
      "grading",
    ].forEach((k) => params.delete(k));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const selectClass =
    "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200 focus:border-blue-500 focus:outline-none";

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 shadow-xs space-y-3">
      {/* 검색창 + 상세 필터 토글 + 초기화 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => updateParam("q", e.target.value)}
            placeholder="교과목명, 영문명, 학수번호 검색..."
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white dark:focus:bg-zinc-950 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDetail((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            상세 필터
            {showDetail ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            전체 초기화
          </button>
        </div>
      </div>

      {/* 기본 필터 */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        <select value={college} onChange={(e) => updateParam("college", e.target.value)} className={selectClass} aria-label="대학(원)">
          <option value="">대학(원) 전체</option>
          {colleges.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select value={department} onChange={(e) => updateParam("department", e.target.value)} className={selectClass} aria-label="학과(부)">
          <option value="">학과(부) 전체</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select value={category} onChange={(e) => updateParam("category", e.target.value)} className={selectClass} aria-label="이수구분">
          <option value="">이수구분 전체</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select value={area} onChange={(e) => updateParam("area", e.target.value)} className={selectClass} aria-label="이수영역">
          <option value="">이수영역 전체</option>
          {areas.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>

        <select value={grade} onChange={(e) => updateParam("grade", e.target.value)} className={selectClass} aria-label="학년">
          <option value="">학년 전체</option>
          {grades.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <select value={professor} onChange={(e) => updateParam("professor", e.target.value)} className={selectClass} aria-label="담당교수">
          <option value="">담당교수 전체</option>
          {professors.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select value={credit} onChange={(e) => updateParam("credit", e.target.value)} className={selectClass} aria-label="학점">
          <option value="">학점 전체</option>
          {credits.map((cr) => (
            <option key={cr} value={cr}>{cr}학점</option>
          ))}
        </select>

        <select value={foreign} onChange={(e) => updateParam("foreign", e.target.value)} className={selectClass} aria-label="원어강의 여부">
          <option value="">원어강의 전체</option>
          {foreigns.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {/* 상세 필터 */}
      {showDetail && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 sm:grid-cols-4">
          <select value={classDivision} onChange={(e) => updateParam("classDivision", e.target.value)} className={selectClass} aria-label="수업구분">
            <option value="">수업구분 전체</option>
            {classDivisions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>

          <select value={classType} onChange={(e) => updateParam("classType", e.target.value)} className={selectClass} aria-label="수업유형">
            <option value="">수업유형 전체</option>
            {classTypes.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>

          <select value={intensive} onChange={(e) => updateParam("intensive", e.target.value)} className={selectClass} aria-label="집중이수제">
            <option value="">집중이수제 전체</option>
            {intensives.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>

          <select value={grading} onChange={(e) => updateParam("grading", e.target.value)} className={selectClass} aria-label="성적평가">
            <option value="">성적평가 전체</option>
            {gradings.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
