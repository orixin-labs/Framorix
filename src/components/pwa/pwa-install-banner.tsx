"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALLED_FLAG = "framorix-pwa-installed";

export function PwaInstallBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showIos, setShowIos] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as { standalone?: boolean }).standalone === true ||
      localStorage.getItem(INSTALLED_FLAG) === "true";
    setInstalled(standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      localStorage.setItem(INSTALLED_FLAG, "true");
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    const nav = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<{ isInstalled?: boolean }[]>;
    };
    if (nav.getInstalledRelatedApps) {
      nav
        .getInstalledRelatedApps()
        .then((apps) => {
          if (apps.some((a) => a.isInstalled)) setInstalled(true);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!isMounted || installed || dismissed) return null;

  const handleInstall = async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        localStorage.setItem(INSTALLED_FLAG, "true");
        setInstalled(true);
      }
      setDeferred(null);
    } else {
      setShowIos(true);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 mb-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 px-4 py-2.5 shadow-2xs dark:border-slate-800/80 dark:bg-[#111622]/90">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <img
            src="/framorix-logo.svg"
            alt="Framorix"
            className="w-10 h-10 sm:w-9 sm:h-9 shrink-0 rounded-xl"
          />
          <span className="text-xs sm:text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
            Install Framorix as an app for instant offline access
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {showIos && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap Share → Add to Home Screen
            </span>
          )}
          <button
            type="button"
            onClick={handleInstall}
            className="shrink-0 whitespace-nowrap rounded-lg bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#14A2EA] dark:hover:bg-[#0EA5E9]"
          >
            Install App
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install banner"
            className="shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4"/>
          </button>
        </div>
      </div>
    </div>
  );
}