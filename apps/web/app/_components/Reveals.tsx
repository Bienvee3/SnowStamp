"use client";

import { useEffect } from "react";

/** Adds `is-in` to every [data-reveal] (and [data-reveal-self]) element the first time it scrolls into view. Renders nothing. */
export function Reveals() {
  useEffect(() => {
    const targets = [...document.querySelectorAll("[data-reveal], [data-reveal-self]")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.2 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
