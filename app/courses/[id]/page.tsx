import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CourseRow } from "@/lib/courses";
import { Breadcrumb } from "@/app/components/Breadcrumb";

async function CourseDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  const supabase = await createClient();
  const { data } = await supabase
    .from("school")
    .select("*")
    .eq("학수번호", decodedId)
    .limit(1)
    .maybeSingle();

  const course = data as CourseRow | null;
  if (!course) {
    notFound();
  }

  const courseName = course.교과목명 || course.학수번호 || "강좌 상세";

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "홈", href: "/" },
          { label: "전체 교과목 대시보드", href: "/" },
          { label: "전체 강좌 목록", href: "/courses", preserveQuery: true },
          { label: courseName },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {courseName}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          학수번호: <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">{course.학수번호}</span>
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xs grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">대학(원) / 학과(부)</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course["대학(원)"] || "-"} · {course["학과(부)"] || "-"}
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">담당교수</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course.담당교수 || "-"}
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">이수구분 / 학점</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course.이수구분 || "-"} · {course.학점 ?? "-"}학점
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">정원 / 수강</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course.정원 ?? "-"}명 / {course.수강 ?? "-"}명
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">시간표 / 강의실</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course["시간표(시간)"] || "-"} ({course.강의실 || "-"})
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">원어강의</span>
          <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
            {course.원어강의 || "-"}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-zinc-500">강좌 상세 정보를 불러오는 중...</div>
      }
    >
      <CourseDetailContent params={params} />
    </Suspense>
  );
}
