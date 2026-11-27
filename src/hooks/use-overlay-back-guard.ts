"use client";

import { useEffect, useRef } from "react";

export function useOverlayBackGuard(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    window.history.pushState({ framorixOverlay: true }, "");

    const onPop = () => {
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);

    return () => {
      window.removeEventListener("popstate", onPop);
      // Intentionally do NOT call history.back() here: doing so cancels
      // Next.js <Link> navigations and hash scrolls when a drawer link is
      // clicked. The pushed marker is harmless and is consumed by the next
      // back gesture if the user dismisses via the X/backdrop instead.
    };
  }, [isOpen]);
}