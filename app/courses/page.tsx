import { Suspense } from "react";
import { fetchAllCourses } from "@/lib/courses";
import CoursesView from "./CoursesView";

export default async function CoursesPage() {
  const courses = await fetchAllCourses();

  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-zinc-500">강좌 목록을 불러오는 중...</div>
      }
    >
      <CoursesView courses={courses} />
    </Suspense>
  );
}
