"use client";

import { useEffect } from "react";

/** When a link targets something inside a closed <details> (e.g. a source [n]), open it and scroll there. */
export function OpenOnHash() {
  useEffect(() => {
    function reveal() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      let p: HTMLElement | null = el.parentElement;
      let opened = false;
      while (p) {
        if (p instanceof HTMLDetailsElement && !p.open) {
          p.open = true;
          opened = true;
        }
        p = p.parentElement;
      }
      if (opened) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return null;
}
