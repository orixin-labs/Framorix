"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LiveStatsBadge } from "@/components/ui/live-stats-badge";

export function Footer() {
  const pathname = usePathname();

  const handleSamePageClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPath: string
  ) => {
    if (pathname === targetPath) {
      e.preventDefault();
      window.history.replaceState(null, "", targetPath);
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B0F19]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Link
                href="/"
                onClick={(e) => handleSamePageClick(e, "/")}
                className="group inline-flex items-center gap-2.5"
              >
                <img
                  src="/framorix-logo.svg"
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0"
                />
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  Framorix
                </span>
              </Link>
              <a
                href="https://orixinlabs.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] sm:text-xs whitespace-nowrap text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                by Orixin Labs
              </a>
            </div>
            <p className="max-w-lg text-sm text-slate-600 dark:text-slate-400">
              Framorix is a free, open-source utility by Orixin Labs to remove AI
              labels and EXIF metadata, AI upscale, crop, resize, export Base64
              code, and generate favicon packages.
            </p>
            <div className="pt-1">
              <span className="mt-3 inline-flex rounded-md border border-[#5235C6]/20 bg-[#5235C6]/[0.07] px-2 py-0.5 font-mono text-[11px] font-medium text-[#5235C6] dark:border-indigo-400/25 dark:bg-[#5235C6]/20 dark:text-indigo-300">
                MIT Open Source
              </span>
            </div>
          </div>

          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <Link
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
              href="/privacy"
              onClick={(e) => handleSamePageClick(e, "/privacy")}
            >
              Privacy Policy
            </Link>
            <Link
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
              href="/terms"
              onClick={(e) => handleSamePageClick(e, "/terms")}
            >
              Terms of Use
            </Link>
            <a
              href="https://github.com/orixin-labs/framorix"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              GitHub
            </a>
            <a
              href="https://orixinlabs.com"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Orixin Labs
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800/60 dark:text-slate-500">
          <span>© 2026 Orixin Labs. All rights reserved.</span>
          <LiveStatsBadge/>
        </div>
      </div>
    </footer>
  );
}