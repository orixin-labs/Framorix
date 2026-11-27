import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-[#F8FAFC]/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F19]/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand Identity */}
        <Link className="group flex items-center gap-2.5 focus:outline-none" href="/">
          <img
            src="/framorix-logo.svg"
            alt="Framorix"
            className="h-7 w-7 shrink-0"
          />
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Framorix
            </span>
            <span className="hidden text-xs font-medium text-slate-400 sm:inline dark:text-slate-500">
              by Orixin Labs
            </span>
          </div>
        </Link>

        {/* Navigation Links & Controls (Privacy/Terms intentionally kept in Footer only) */}
        <div className="flex items-center gap-2 sm:gap-5">
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300"
          >
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" href="/#tool">
              Tool
            </Link>
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" href="/#how-it-works">
              How It Works
            </Link>
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" href="/#faq">
              FAQ
            </Link>
          </nav>

          <a
            href="https://github.com/orixin-labs/Framorix"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View Framorix open-source repository on GitHub"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
            <span>Open Source</span>
          </a>

          <ThemeToggle/>
        </div>
      </div>
    </header>
  );
}