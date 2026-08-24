"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function MotionObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const autoRevealSelectors = [
      ".page-hero__inner",
      ".section-heading",
      ".panel-heading",
      ".panel:not(.dashboard-grid > .panel)",
      ".dashboard-grid > .panel",
      ".dashboard-section",
      ".process-step",
      ".setup-card",
      ".catalog-record",
      ".recommendation-card",
      ".document-review-record",
      ".privacy-record",
      ".accessible-chart",
    ].join(",");
    document.querySelectorAll<HTMLElement>(autoRevealSelectors).forEach((element) => {
      if (!element.hasAttribute("data-reveal")) element.dataset.reveal = "rise";
    });
    document.querySelectorAll<HTMLElement>(".metric-grid, .dashboard-grid, .setup-grid, .process-list, .analytics-grid, .catalog-list").forEach((element) => {
      if (!element.hasAttribute("data-stagger")) element.setAttribute("data-stagger", "");
    });

    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    document.querySelectorAll<HTMLElement>("[data-stagger]").forEach((group) => {
      Array.from(group.querySelectorAll<HTMLElement>(":scope > [data-reveal]")).forEach((element, index) => {
        if (!element.style.getPropertyValue("--reveal-delay")) {
          element.style.setProperty("--reveal-delay", `${Math.min(index * 65, 325)}ms`);
        }
      });
    });

    let scrollFrame = 0;
    const updatePagePosition = () => {
      scrollFrame = 0;
      const scrollable = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / scrollable, 0), 1);
      root.style.setProperty("--scroll-progress", String(progress));
      root.style.setProperty("--hero-parallax", `${Math.min(window.scrollY * 0.1, 56)}px`);
      body.classList.toggle("has-scrolled", window.scrollY > 24);
    };
    const onScroll = () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updatePagePosition);
    };
    updatePagePosition();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (reducedMotion) {
      root.classList.remove("motion-ready");
      elements.forEach((element) => element.classList.add("is-visible"));
      return () => {
        window.removeEventListener("scroll", onScroll);
        if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      };
    }

    root.classList.add("motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8%", threshold: 0.12 },
    );

    elements.forEach((element) => observer.observe(element));

    const interactiveElements = finePointer
      ? Array.from(document.querySelectorAll<HTMLElement>("[data-interactive]"))
      : [];
    const pointerHandlers = interactiveElements.map((element) => {
      const move = (event: PointerEvent) => {
        const bounds = element.getBoundingClientRect();
        element.style.setProperty("--pointer-x", `${event.clientX - bounds.left}px`);
        element.style.setProperty("--pointer-y", `${event.clientY - bounds.top}px`);
      };
      const leave = () => {
        element.style.setProperty("--pointer-x", "50%");
        element.style.setProperty("--pointer-y", "50%");
      };
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerleave", leave);
      return { element, move, leave };
    });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      pointerHandlers.forEach(({ element, move, leave }) => {
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerleave", leave);
      });
    };
  }, [pathname]);

  return <div className="page-scroll-progress" aria-hidden="true"><span /></div>;
}
