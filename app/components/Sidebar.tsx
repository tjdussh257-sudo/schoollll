"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Building2,
  Tags,
  GraduationCap,
  Users,
  PieChart,
  Globe,
  CalendarClock,
  Layers,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  TrendingUp,
  Clock,
  CalendarDays,
  FileSpreadsheet,
  SlidersHorizontal,
} from "lucide-react";

export interface CollegeTreeItem {
  college: string;
  departments: string[];
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (pathname: string, searchParams: URLSearchParams, hash: string) => boolean;
  filterKey?: string;
  hashId?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "대시보드",
    items: [
      {
        id: "overview",
        label: "전체 현황",
        href: "/",
        icon: LayoutDashboard,
        match: (pathname, _sp, hash) => pathname === "/" && !hash,
      },
    ],
  },
  {
    title: "강좌 탐색",
    items: [
      {
        id: "courses-all",
        label: "전체 강좌 목록",
        href: "/courses",
        icon: BookOpen,
        match: (pathname, sp) => pathname === "/courses" && !sp.get("filter"),
      },
      {
        id: "courses-dept",
        label: "대학(원)·학과(부)별",
        href: "/courses",
        filterKey: "department",
        icon: Building2,
        match: (pathname, sp) => pathname === "/courses" && sp.get("filter") === "department",
      },
      {
        id: "courses-category",
        label: "이수구분·이수영역별",
        href: "/courses",
        filterKey: "category",
        icon: Tags,
        match: (pathname, sp) => pathname === "/courses" && sp.get("filter") === "category",
      },
      {
        id: "courses-grade",
        label: "대상 학년별",
        href: "/courses",
        filterKey: "grade",
        icon: GraduationCap,
        match: (pathname, sp) => pathname === "/courses" && sp.get("filter") === "grade",
      },
    ],
  },
  {
    title: "개설·수강 분석",
    items: [
      {
        id: "professor-top8",
        label: "담당 교수별 강좌수 (Top 8)",
        href: "/#professor-top8",
        hashId: "professor-top8",
        icon: Users,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#professor-top8",
      },
      {
        id: "credit-ratio",
        label: "학점 구성 비율",
        href: "/#credit-ratio",
        hashId: "credit-ratio",
        icon: PieChart,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#credit-ratio",
      },
      {
        id: "foreign-lecture",
        label: "원어강의 비율",
        href: "/#foreign-lecture",
        hashId: "foreign-lecture",
        icon: Globe,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#foreign-lecture",
      },
      {
        id: "schedule-dist",
        label: "요일·시간대별 강좌 분포",
        href: "/#schedule-dist",
        hashId: "schedule-dist",
        icon: CalendarClock,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#schedule-dist",
      },
      {
        id: "class-type",
        label: "수업구분·수업유형별 현황",
        href: "/#class-type",
        hashId: "class-type",
        icon: Layers,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#class-type",
      },
      {
        id: "enrollment-status",
        label: "정원 대비 수강 현황",
        href: "/#enrollment-status",
        hashId: "enrollment-status",
        icon: BarChart3,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#enrollment-status",
      },
      {
        id: "teaching-method",
        label: "수업방법 유형 분포",
        href: "/#teaching-method",
        hashId: "teaching-method",
        icon: SlidersHorizontal,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#teaching-method",
      },
      {
        id: "category-enrollment",
        label: "이수구분별 강좌 수/수강 인원",
        href: "/#category-enrollment",
        hashId: "category-enrollment",
        icon: FileSpreadsheet,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#category-enrollment",
      },
      {
        id: "avg-enrollment-rate",
        label: "평균 수강률",
        href: "/#avg-enrollment-rate",
        hashId: "avg-enrollment-rate",
        icon: TrendingUp,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#avg-enrollment-rate",
      },
      {
        id: "college-summary",
        label: "대학별 강좌 분석 요약",
        href: "/#college-summary",
        hashId: "college-summary",
        icon: Building2,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#college-summary",
      },
      {
        id: "course-detail-info",
        label: "상세 강좌 정보",
        href: "/#course-detail-info",
        hashId: "course-detail-info",
        icon: BookOpen,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#course-detail-info",
      },
      {
        id: "hourly-courses",
        label: "시간 별 강좌 수",
        href: "/#hourly-courses",
        hashId: "hourly-courses",
        icon: Clock,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#hourly-courses",
      },
      {
        id: "daily-courses",
        label: "요일별 수업 강좌 수",
        href: "/#daily-courses",
        hashId: "daily-courses",
        icon: CalendarDays,
        match: (pathname, _sp, hash) => pathname === "/" && hash === "#daily-courses",
      },
    ],
  },
];

function buildPreservedHref(
  item: NavItem,
  currentSearchParams: URLSearchParams
): string {
  const params = new URLSearchParams(currentSearchParams.toString());

  if (item.filterKey) {
    params.set("filter", item.filterKey);
  } else if (item.href === "/courses") {
    params.delete("filter");
  }

  const queryString = params.toString();
  const basePath = item.href.split("#")[0];
  const hash = item.hashId ? `#${item.hashId}` : "";

  return `${basePath}${queryString ? `?${queryString}` : ""}${hash}`;
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  isMobile = false,
  collegeTree = [],
}: {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
  collegeTree?: CollegeTreeItem[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [currentHash, setCurrentHash] = useState("");
  const [expandedColleges, setExpandedColleges] = useState<Record<string, boolean>>({});

  const selectedCollege = searchParams.get("college") ?? "";
  const selectedDepartment = searchParams.get("department") ?? "";

  const totalDepartments = collegeTree.reduce(
    (sum, item) => sum + item.departments.length,
    0
  );

  const toggleCollegeExpand = (college: string) => {
    setExpandedColleges((prev) => ({
      ...prev,
      [college]: !(prev[college] ?? true),
    }));
  };

  useEffect(() => {
    const updateHash = () => {
      setCurrentHash(window.location.hash || "");
    };
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  const handleLinkClick = (item: NavItem) => {
    if (item.hashId) {
      setCurrentHash(`#${item.hashId}`);
    } else {
      setCurrentHash("");
    }
    if (isMobile && onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 select-none">
      {/* 상단 헤더 */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-blue-100 dark:border-zinc-800 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 dark:from-blue-950/30 dark:to-zinc-950 min-h-[72px]">
        {!collapsed ? (
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/INU.png"
              alt="인천대학교 로고"
              className="h-9 w-9 shrink-0 rounded-lg object-contain bg-white p-0.5 shadow-xs"
            />
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-bold tracking-tight text-blue-950 dark:text-zinc-100 truncate">
                전체 교과목 대시보드
              </span>
              <span className="mt-0.5 inline-flex items-center w-fit rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white">
                2026년 2학기
              </span>
            </div>
          </div>
        ) : (
          <img
            src="/INU.png"
            alt="인천대학교 로고"
            title="전체 교과목 대시보드 (2026년 2학기)"
            className="mx-auto h-9 w-9 rounded-lg object-contain bg-white p-0.5 shadow-xs"
          />
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="메뉴 닫기"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
            title={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* 메뉴 목록 */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {group.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname, searchParams, currentHash);
                const targetHref = buildPreservedHref(item, searchParams);

                return (
                  <li key={item.id} className="relative group">
                    <Link
                      href={targetHref}
                      onClick={() => handleLinkClick(item)}
                      title={collapsed ? item.label : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/50 dark:text-blue-300"
                          : "text-zinc-600 font-normal hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                      } ${collapsed ? "justify-center px-2" : ""}`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>

                    {/* 접힌 상태에서도 메뉴 이름을 확인할 수 있는 커스텀 툴팁 */}
                    {collapsed && (
                      <div className="pointer-events-none fixed left-16 z-50 ml-2 hidden -translate-y-8 whitespace-nowrap rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md group-hover:block dark:bg-zinc-800">
                        {item.label}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* 대학(원) 목록 트리 */}
        {!collapsed && collegeTree.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="px-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              대학(원) 목록 ({collegeTree.length})
            </div>
            <ul className="space-y-1">
              {collegeTree.map((item) => {
                const isExpanded = expandedColleges[item.college] ?? true;
                const isCollegeActive =
                  selectedCollege === item.college && !selectedDepartment;

                const collegeParams = new URLSearchParams(searchParams.toString());
                collegeParams.set("college", item.college);
                collegeParams.delete("department");
                const collegeHref = `${pathname}?${collegeParams.toString()}`;

                return (
                  <li key={item.college}>
                    <div className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900">
                      <Link
                        href={collegeHref}
                        onClick={() => isMobile && onCloseMobile?.()}
                        className={`flex flex-1 items-center gap-2 text-xs truncate ${
                          isCollegeActive
                            ? "font-semibold text-blue-700 dark:text-blue-300"
                            : "font-medium text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        <GraduationCap className="h-4 w-4 shrink-0 text-zinc-400" />
                        <span className="truncate">{item.college}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCollegeExpand(item.college)}
                        className="flex items-center gap-1.5 pl-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        aria-label={`${item.college} 학과 펼치기/접기`}
                      >
                        <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-300 tabular-nums">
                          {item.departments.length}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            isExpanded ? "" : "-rotate-90"
                          }`}
                        />
                      </button>
                    </div>

                    {isExpanded && item.departments.length > 0 && (
                      <ul className="ml-4 mt-1 space-y-0.5 border-l border-zinc-200 dark:border-zinc-800 pl-3">
                        {item.departments.map((dept) => {
                          const isDeptActive =
                            selectedCollege === item.college &&
                            selectedDepartment === dept;
                          const deptParams = new URLSearchParams(searchParams.toString());
                          deptParams.set("college", item.college);
                          deptParams.set("department", dept);
                          const deptHref = `${pathname}?${deptParams.toString()}`;

                          return (
                            <li key={`${item.college}-${dept}`}>
                              <Link
                                href={deptHref}
                                onClick={() => isMobile && onCloseMobile?.()}
                                className={`block rounded-md px-2 py-1 text-xs truncate transition-colors ${
                                  isDeptActive
                                    ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                                }`}
                              >
                                {dept}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* 사이드바 하단 요약 */}
      {!collapsed && collegeTree.length > 0 && (
        <div className="border-t border-zinc-200 dark:border-zinc-800 px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span>
            전체 {collegeTree.length}개 대학 · {totalDepartments}개 학과(부)
          </span>
        </div>
      )}
    </div>
  );
}

export function SidebarShell({
  children,
  collegeTree = [],
}: {
  children: React.ReactNode;
  collegeTree?: CollegeTreeItem[];
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-zinc-50 dark:bg-black">
      {/* 데스크톱 고정 사이드바 */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <Suspense fallback={<div className="h-full w-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800" />}>
          <SidebarContent
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((prev) => !prev)}
            collegeTree={collegeTree}
          />
        </Suspense>
      </aside>

      {/* 모바일 드로어 오버레이 */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 모바일 드로어 */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Suspense fallback={null}>
          <SidebarContent
            collapsed={false}
            isMobile
            onCloseMobile={() => setMobileOpen(false)}
            collegeTree={collegeTree}
          />
        </Suspense>
      </aside>

      {/* 메인 콘텐츠 영역 */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* 모바일 상단 바 */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="메뉴 열기"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              전체 교과목 대시보드
            </span>
            <span className="rounded bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
              2026년 2학기
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>

        <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-4 sm:px-6 lg:px-8 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>made by Seoyeon Noh</span>
            <div className="flex items-center gap-4">
              <a
                href="http://www.inu.ac.kr"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors"
              >
                인천대학교 홈페이지
              </a>
              <a
                href="http://portal.inu.ac.kr"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors"
              >
                INU 포털
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
