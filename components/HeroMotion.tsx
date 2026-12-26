"use client";

import { useEffect } from "react";
import gsap from "gsap";

export function HeroMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = gsap.utils.toArray<HTMLElement>(".hero [data-hero-reveal]");
    if (!targets.length) return;
    const context = gsap.context(() => {
      gsap.fromTo(
        targets,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.05, stagger: 0.16, ease: "power3.out", delay: 0.15 }
      );
    });
    return () => context.revert();
  }, []);

  return null;
}
