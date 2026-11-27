"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Copy, Check, Search } from "lucide-react";
import type {
  MetadataCategory,
  MetadataFieldEntry,
} from "@/types/studio";
import { useOverlayBackGuard } from "@/hooks/use-overlay-back-guard";

interface MetadataModalProps {
  open: boolean;
  onClose: () => void;
  fileName: string;
  fields: MetadataFieldEntry[];
}

type FilterValue = "all" | MetadataCategory;

const CATEGORY_META: {
  value: FilterValue;
  label: string;
  dot: string;
}[] = [
  { value: "all", label: "All", dot: "bg-slate-400" },
  { value: "ai", label: "AI & C2PA", dot: "bg-[#5235C6]" },
  { value: "exif", label: "Camera EXIF", dot: "bg-sky-500" },
  { value: "gps", label: "GPS", dot: "bg-amber-500" },
  { value: "file", label: "File & Color", dot: "bg-sky-500" },
];

export function MetadataModal({
  open,
  onClose,
  fileName,
  fields,
}: MetadataModalProps) {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useOverlayBackGuard(open, onClose);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    return () => {
      window.removeEventListener("keydown", handleKey);
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      html.style.overscrollBehavior = "";
      body.style.overscrollBehavior = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: fields.length };
    for (const f of fields) {
      map[f.category] = (map[f.category] ?? 0) + 1;
    }
    return map;
  }, [fields]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fields.filter((f) => {
      if (filter !== "all" && f.category !== filter) return false;
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.value.toLowerCase().includes(q)
      );
    });
  }, [fields, filter, query]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(fields, null, 2));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Complete Image Metadata"
    >
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#111622]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Complete Image Metadata
              </h2>
              <span className="whitespace-nowrap shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {fields.length} fields
              </span>
            </div>
            <p
              className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400"
              title={fileName}
            >
              {fileName}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400"/>
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5"/>
                  <span>Copy JSON</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close metadata dialog"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4"/>
            </button>
          </div>
        </div>

        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_META.map((cat) => {
              const active = filter === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setFilter(cat.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-600"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-[#0B0F19] dark:text-slate-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${cat.dot}`}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "opacity-80" : "text-slate-400"
                    }`}
                  >
                    {counts[cat.value] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name or value…"
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F19] dark:text-white"
            />
          </div>
        </div>

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          style={{ overscrollBehavior: "contain" }}
        >
          {visible.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No metadata fields match your filters.
            </p>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-[#0B0F19] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2 font-semibold">Field</th>
                  <th className="px-4 py-2 font-semibold">Value</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visible.map((f) => (
                  <tr key={f.id} className="align-top">
                    <td className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                      {f.label}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs break-all text-slate-600 dark:text-slate-300">
                      {f.value}
                    </td>
                    <td className="px-4 py-2">
                      {f.strippedOnExport ? (
                        <span className="inline-flex whitespace-nowrap rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                          Stripped on Export
                        </span>
                      ) : (
                        <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          File Info
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}