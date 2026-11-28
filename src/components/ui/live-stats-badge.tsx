"use client";

import { useEffect, useState } from "react";

const formatter = new Intl.NumberFormat("en-US");

export function LiveStatsBadge() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => {
        if (active && typeof d?.totalProcessed === "number") {
          setCount(d.totalProcessed);
        }
      })
      .catch(() => {});

    const onIncrement = () => {
      setCount((c) => (c === null ? 1 : c + 1));
    };
    window.addEventListener("framorix:stat-incremented", onIncrement);
    return () => {
      active = false;
      window.removeEventListener("framorix:stat-incremented", onIncrement);
    };
  }, []);

  if (!count || count <= 0) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"/>
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"/>
      </span>
      {formatter.format(count)} images processed locally
    </span>
  );
}