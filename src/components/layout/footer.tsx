import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B0F19]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <img
                src="/framorix-logo.svg"
                alt="Framorix"
                className="h-5 w-5 shrink-0"
              />
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                Framorix
              </span>
              <span className="text-[11px] sm:text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
                by Orixin Labs
              </span>
            </div>
            <p className="max-w-lg text-sm text-slate-600 dark:text-slate-400">
              Framorix is a free, open-source browser utility by Orixin Labs to
              remove AI labels and EXIF metadata, AI upscale, crop, resize,
              export Base64 code, and generate favicon packages.
            </p>
            <div className="pt-1">
              <span className="mt-3 inline-flex rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                MIT Open Source
              </span>
            </div>
          </div>

          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" href="/privacy">
              Privacy Policy
            </Link>
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" href="/terms">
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
              orixinlabs.com
            </a>
          </nav>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-500 dark:border-slate-800/60 dark:text-slate-500">
          © 2026 Orixin Labs. All rights reserved.
        </div>
      </div>
    </footer>
  );
}