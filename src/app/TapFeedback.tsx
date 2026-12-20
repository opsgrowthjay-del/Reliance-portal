"use client";

import { useEffect } from "react";

export function TapFeedback() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function pressedTarget(event: Event): HTMLElement | null {
      const node = event.target;
      if (!(node instanceof Element)) return null;
      const target = node.closest("button, .choice, .lead-card, .stat-button");
      if (!(target instanceof HTMLElement)) return null;
      if (target.hasAttribute("disabled") || target.getAttribute("aria-disabled") === "true") return null;
      return target;
    }

    function onPointerDown(event: PointerEvent) {
      const target = pressedTarget(event);
      if (!target) return;
      target.classList.add("is-pressed");
      if (event.pointerType === "touch" && !reduceMotion.matches && typeof navigator.vibrate === "function") {
        navigator.vibrate(12);
      }
    }

    function clearPressed() {
      document.querySelectorAll(".is-pressed").forEach((element) => element.classList.remove("is-pressed"));
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", clearPressed);
    document.addEventListener("pointercancel", clearPressed);
    document.addEventListener("pointerleave", clearPressed);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", clearPressed);
      document.removeEventListener("pointercancel", clearPressed);
      document.removeEventListener("pointerleave", clearPressed);
    };
  }, []);

  return null;
}
