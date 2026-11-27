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
      if (window.history.state && window.history.state.framorixOverlay) {
        window.history.back();
      }
    };
  }, [isOpen]);
}