"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  preserveQuery?: boolean;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const searchParams = useSearchParams();
  const qs = searchParams.toString();

  return (
    <nav aria-label="브레드크럼" className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        const targetHref =
          item.href && item.preserveQuery && qs
            ? `${item.href}?${qs}`
            : item.href;

        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />}
            {!isLast && targetHref ? (
              <Link
                href={targetHref}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
