import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SidebarShell, type CollegeTreeItem } from "./components/Sidebar";
import { fetchAllCourses } from "@/lib/courses";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "전체 교과목 대시보드 | 2026년 2학기",
  description: "2026년 2학기 전체 교과목 개설 및 수강 현황 대시보드",
};

async function SidebarWithData({ children }: { children: React.ReactNode }) {
  const courses = await fetchAllCourses();
  const treeMap = new Map<string, Set<string>>();

  for (const row of courses) {
    const college = (row["대학(원)"] ?? "").trim();
    const dept = (row["학과(부)"] ?? "").trim();
    if (!college) continue;
    if (!treeMap.has(college)) treeMap.set(college, new Set());
    if (dept) treeMap.get(college)!.add(dept);
  }

  const collegeTree: CollegeTreeItem[] = Array.from(treeMap.entries())
    .map(([college, depts]) => ({
      college,
      departments: Array.from(depts).sort((a, b) => a.localeCompare(b, "ko")),
    }))
    .sort((a, b) => {
      if (a.college === "인문대학" && b.college === "경영대학") return -1;
      if (a.college === "경영대학" && b.college === "인문대학") return 1;
      return a.college.localeCompare(b.college, "ko");
    });

  return <SidebarShell collegeTree={collegeTree}>{children}</SidebarShell>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<SidebarShell>{children}</SidebarShell>}>
          <SidebarWithData>{children}</SidebarWithData>
        </Suspense>
      </body>
    </html>
  );
}
