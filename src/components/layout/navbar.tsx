"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useOverlayBackGuard } from "@/hooks/use-overlay-back-guard";

const NAV_LINKS = [
  { href: "/#tool", label: "Tool" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#faq", label: "FAQ" },
];

const GITHUB_URL = "https://github.com/orixin-labs/framorix";
const ORIXIN_URL = "https://orixinlabs.com";

function GitHubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!pathname) return;
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      document.documentElement.scrollTop = 0;
    }
  }, [pathname]);

  useOverlayBackGuard(open, () => setOpen(false));

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    if (pathname === "/" && href.startsWith("/#")) {
      const id = href.split("#")[1];
      if (id) {
        e.preventDefault();
        setOpen(false);
        requestAnimationFrame(() => {
          document
            .getElementById(id)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        return;
      }
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      html.style.overscrollBehavior = "";
      body.style.overscrollBehavior = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-[#F8FAFC]/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F19]/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          className="group flex items-center gap-2.5 focus:outline-none"
          href="/"
          onClick={(e) => {
            if (pathname === "/") {
              e.preventDefault();
              window.history.replaceState(null, "", "/");
              setOpen(false);
              window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
            }
          }}
        >
          <img src="/framorix-logo.svg" alt="" aria-hidden="true" className="h-7 w-7 shrink-0"/>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Framorix
            </span>
            <span className="text-[11px] sm:text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
              by Orixin Labs
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-5">
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                className="transition-colors hover:text-slate-900 dark:hover:text-white"
                href={link.href}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View Framorix open-source repository on GitHub"
            className="hidden h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:inline-flex dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
          >
            <GitHubIcon/>
            <span>Open Source</span>
          </a>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle/>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300 dark:hover:bg-slate-800/80"
            >
              <Menu className="h-5 w-5"/>
            </button>
          </div>

          <div className="hidden lg:block">
            <ThemeToggle/>
          </div>
        </div>
      </div>

      {open &&
        mounted &&
        createPortal(
          <div className="lg:hidden">
            <div
              className="fixed inset-0 z-[9998] bg-slate-950/55 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="fixed top-0 right-0 bottom-0 z-[9999] flex w-[60%] min-w-[240px] max-w-[310px] flex-col justify-between border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#0B0F19]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close menu"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111622] dark:text-slate-300"
                  >
                    <X className="h-4 w-4"/>
                  </button>
                </div>
                <nav className="mt-5 flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={(e) => handleNavClick(e, link.href)}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
                <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex flex-col gap-1">
                    <Link
                      href="/privacy"
                      onClick={(e) => handleNavClick(e, "/privacy")}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Privacy Policy
                    </Link>
                    <Link
                      href="/terms"
                      onClick={(e) => handleNavClick(e, "/terms")}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Terms of Use
                    </Link>
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      GitHub Repository
                    </a>
                    <a
                      href={ORIXIN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Orixin Labs
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}