import { Suspense } from "react";
import { fetchAllCourses } from "@/lib/courses";
import { DashboardClient } from "./components/DashboardClient";

export default async function Home() {
  const courses = await fetchAllCourses();

  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-zinc-500">대시보드를 불러오는 중...</div>
      }
    >
      <DashboardClient courses={courses} />
    </Suspense>
  );
}
