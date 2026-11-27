"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { AspectRatioPreset, CropRect } from "@/types/studio";

type Nullable<T> = T | null;

interface CropCanvasProps {
  previewUrl: string;
  imageWidth: number;
  imageHeight: number;
  crop: CropRect;
  aspectPreset: AspectRatioPreset;
  onChangeCrop: (nextCrop: CropRect) => void;
}

type DragMode = Nullable<
  "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w"
>;

interface DragSnapshot {
  clientX: number;
  clientY: number;
  startCrop: CropRect;
  stageWidth: number;
  stageHeight: number;
}

const MIN_CROP_PX = 24;

export function getNumericAspectRatio(
  preset: AspectRatioPreset,
  imageWidth: number,
  imageHeight: number
): Nullable<number> {
  switch (preset) {
    case "free":
      return null;
    case "original":
      return imageWidth / Math.max(1, imageHeight);
    case "1:1":
      return 1;
    case "4:5":
      return 4 / 5;
    case "9:16":
      return 9 / 16;
    case "16:9":
      return 16 / 9;
    case "3:2":
      return 3 / 2;
    case "2:3":
      return 2 / 3;
    case "4:3":
      return 4 / 3;
    case "3:4":
      return 3 / 4;
  }
}

export function computeCenteredAspectCrop(
  preset: AspectRatioPreset,
  imageWidth: number,
  imageHeight: number
): CropRect {
  const targetRatio = getNumericAspectRatio(preset, imageWidth, imageHeight);
  if (!targetRatio) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }

  const imageRatio = imageWidth / Math.max(1, imageHeight);
  let normW = 1;
  let normH = 1;

  if (imageRatio > targetRatio) {
    normH = 1;
    normW = (imageHeight * targetRatio) / imageWidth;
  } else {
    normW = 1;
    normH = imageWidth / targetRatio / imageHeight;
  }

  return {
    x: Math.max(0, (1 - normW) / 2),
    y: Math.max(0, (1 - normH) / 2),
    width: Math.min(1, normW),
    height: Math.min(1, normH),
  };
}

export function CropCanvas({
  previewUrl,
  imageWidth,
  imageHeight,
  crop,
  aspectPreset,
  onChangeCrop,
}: CropCanvasProps) {
  const stageRef = useRef<Nullable<HTMLDivElement>>(null);
  const containerRef = useRef<Nullable<HTMLDivElement>>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const dragStartRef = useRef<Nullable<DragSnapshot>>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const compute = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(1, rect.width - 16);
      const availH = Math.max(1, rect.height - 16);
      const scale = Math.min(availW / imageWidth, availH / imageHeight);
      setBox({
        w: Math.max(1, Math.round(imageWidth * scale)),
        h: Math.max(1, Math.round(imageHeight * scale)),
      });
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [imageWidth, imageHeight]);

  const startDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    mode: DragMode
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture errors on older browsers
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startCrop: { ...crop },
      stageWidth: rect.width,
      stageHeight: rect.height,
    };
    setDragMode(mode);
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragMode || !dragStartRef.current) return;

      const { clientX, clientY, startCrop, stageWidth, stageHeight } =
        dragStartRef.current;

      const dxNorm = (e.clientX - clientX) / stageWidth;
      const dyNorm = (e.clientY - clientY) / stageHeight;

      if (dragMode === "move") {
        const nextX = Math.min(
          1 - startCrop.width,
          Math.max(0, startCrop.x + dxNorm)
        );
        const nextY = Math.min(
          1 - startCrop.height,
          Math.max(0, startCrop.y + dyNorm)
        );
        onChangeCrop({
          ...startCrop,
          x: nextX,
          y: nextY,
        });
        return;
      }

      const startLeftPx = startCrop.x * imageWidth;
      const startTopPx = startCrop.y * imageHeight;
      const startRightPx = (startCrop.x + startCrop.width) * imageWidth;
      const startBottomPx = (startCrop.y + startCrop.height) * imageHeight;

      const dxPx = dxNorm * imageWidth;
      const dyPx = dyNorm * imageHeight;

      const lockedRatio = getNumericAspectRatio(
        aspectPreset,
        imageWidth,
        imageHeight
      );

      let left = startLeftPx;
      let top = startTopPx;
      let right = startRightPx;
      let bottom = startBottomPx;

      if (!lockedRatio) {
        if (dragMode.includes("w")) {
          left = Math.min(right - MIN_CROP_PX, Math.max(0, startLeftPx + dxPx));
        }
        if (dragMode.includes("e")) {
          right = Math.max(
            left + MIN_CROP_PX,
            Math.min(imageWidth, startRightPx + dxPx)
          );
        }
        if (dragMode.includes("n")) {
          top = Math.min(bottom - MIN_CROP_PX, Math.max(0, startTopPx + dyPx));
        }
        if (dragMode.includes("s")) {
          bottom = Math.max(
            top + MIN_CROP_PX,
            Math.min(imageHeight, startBottomPx + dyPx)
          );
        }
      } else {
        const anchorX = dragMode.includes("w") ? startRightPx : startLeftPx;
        const anchorY = dragMode.includes("n") ? startBottomPx : startTopPx;

        const rawWidth = dragMode.includes("w")
          ? anchorX - (startLeftPx + dxPx)
          : startRightPx + dxPx - anchorX;

        const maxAvailW = dragMode.includes("w")
          ? anchorX
          : imageWidth - anchorX;
        const maxAvailH = dragMode.includes("n")
          ? anchorY
          : imageHeight - anchorY;

        const maxAllowedW = Math.min(maxAvailW, maxAvailH * lockedRatio);
        const minAllowedW = Math.max(MIN_CROP_PX, MIN_CROP_PX * lockedRatio);

        const clampedW = Math.min(
          maxAllowedW,
          Math.max(Math.min(minAllowedW, maxAllowedW), rawWidth)
        );
        const clampedH = clampedW / lockedRatio;

        if (dragMode.includes("w")) {
          left = anchorX - clampedW;
          right = anchorX;
        } else {
          left = anchorX;
          right = anchorX + clampedW;
        }

        if (dragMode.includes("n")) {
          top = anchorY - clampedH;
          bottom = anchorY;
        } else {
          top = anchorY;
          bottom = anchorY + clampedH;
        }
      }

      onChangeCrop({
        x: Math.max(0, left / imageWidth),
        y: Math.max(0, top / imageHeight),
        width: Math.min(1, (right - left) / imageWidth),
        height: Math.min(1, (bottom - top) / imageHeight),
      });
    },
    [aspectPreset, dragMode, imageHeight, imageWidth, onChangeCrop]
  );

  useEffect(() => {
    if (!dragMode) return;
    const stopDrag = () => {
      setDragMode(null);
      dragStartRef.current = null;
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopDrag);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopDrag);
    };
  }, [dragMode, handlePointerMove]);

  return (
    <div
      ref={containerRef}
      style={{ touchAction: "none" }}
      className="flex h-full w-full items-center justify-center p-2 select-none touch-none"
    >
      <div
        ref={stageRef}
        style={box ? { width: box.w, height: box.h } : undefined}
        className="relative inline-block max-h-full max-w-full overflow-hidden rounded-lg shadow-sm"
      >
        <img
          src={previewUrl}
          alt="Interactive crop workspace"
          draggable={false}
          className="block h-full w-full object-contain pointer-events-none"
        />

        <div
          onPointerDown={(e) => startDrag(e, "move")}
          style={{
            left: `${crop.x * 100}%`,
            top: `${crop.y * 100}%`,
            width: `${crop.width * 100}%`,
            height: `${crop.height * 100}%`,
            boxShadow: "0 0 0 9999px rgba(11, 15, 25, 0.58)",
            touchAction: "none",
          }}
          className="absolute cursor-move border-2 border-[#14A2EA] touch-none"
        >
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            <div className="border-r border-b border-white/30" />
            <div className="border-r border-b border-white/30" />
            <div className="border-b border-white/30" />
            <div className="border-r border-b border-white/30" />
            <div className="border-r border-b border-white/30" />
            <div className="border-b border-white/30" />
            <div className="border-r border-white/30" />
            <div className="border-r border-white/30" />
            <div />
          </div>

          <div
            onPointerDown={(e) => startDrag(e, "nw")}
            aria-label="Resize top-left crop handle"
            style={{ touchAction: "none" }}
            className="absolute -top-3 -left-3 flex h-6 w-6 touch-none items-center justify-center cursor-nwse-resize"
          >
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#14A2EA] bg-[#14A2EA] shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "ne")}
            aria-label="Resize top-right crop handle"
            style={{ touchAction: "none" }}
            className="absolute -top-3 -right-3 flex h-6 w-6 touch-none items-center justify-center cursor-nesw-resize"
          >
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#14A2EA] bg-[#14A2EA] shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "sw")}
            aria-label="Resize bottom-left crop handle"
            style={{ touchAction: "none" }}
            className="absolute -bottom-3 -left-3 flex h-6 w-6 touch-none items-center justify-center cursor-nesw-resize"
          >
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#14A2EA] bg-[#14A2EA] shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "se")}
            aria-label="Resize bottom-right crop handle"
            style={{ touchAction: "none" }}
            className="absolute -bottom-3 -right-3 flex h-6 w-6 touch-none items-center justify-center cursor-nwse-resize"
          >
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#14A2EA] bg-[#14A2EA] shadow-sm"/>
          </div>

          <div
            onPointerDown={(e) => startDrag(e, "n")}
            aria-label="Resize top edge crop handle"
            style={{ touchAction: "none" }}
            className="absolute -top-3 left-1/2 flex h-6 w-6 -translate-x-1/2 touch-none items-center justify-center cursor-ns-resize"
          >
            <span className="h-1 w-4 rounded-full bg-white shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "s")}
            aria-label="Resize bottom edge crop handle"
            style={{ touchAction: "none" }}
            className="absolute -bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 touch-none items-center justify-center cursor-ns-resize"
          >
            <span className="h-1 w-4 rounded-full bg-white shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "w")}
            aria-label="Resize left edge crop handle"
            style={{ touchAction: "none" }}
            className="absolute top-1/2 -left-3 flex h-6 w-6 -translate-y-1/2 touch-none items-center justify-center cursor-ew-resize"
          >
            <span className="h-4 w-1 rounded-full bg-white shadow-sm"/>
          </div>
          <div
            onPointerDown={(e) => startDrag(e, "e")}
            aria-label="Resize right edge crop handle"
            style={{ touchAction: "none" }}
            className="absolute top-1/2 -right-3 flex h-6 w-6 -translate-y-1/2 touch-none items-center justify-center cursor-ew-resize"
          >
            <span className="h-4 w-1 rounded-full bg-white shadow-sm"/>
          </div>
        </div>
      </div>
    </div>
  );
}