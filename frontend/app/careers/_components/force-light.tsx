"use client";

import { useEffect } from "react";

/** Procenter: the careers pages always look like the main site (light), whatever the visitor's theme. */
export function ForceLight() {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    const fix = () => {
      if (root.classList.contains("dark")) root.classList.remove("dark");
      root.style.colorScheme = "light";
    };
    fix();
    const observer = new MutationObserver(fix);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      root.style.colorScheme = "";
      if (wasDark) root.classList.add("dark");
    };
  }, []);
  return null;
}
