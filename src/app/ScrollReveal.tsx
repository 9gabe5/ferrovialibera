"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const sections = [
  "#contenuto > section",
  "#contenuto > .home-shell > section",
  "#contenuto .av-app .av-container > section",
].join(", ");

export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const candidates = Array.from(document.querySelectorAll<HTMLElement>(sections));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("section-enter");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -24px 0px" });

    for (const section of candidates) {
      if (section.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(section);
      }
    }

    return () => {
      observer.disconnect();
      for (const section of candidates) section.classList.remove("section-enter");
    };
  }, [pathname]);

  return null;
}
