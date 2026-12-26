import { useEffect, useRef, useState } from "react";

export function useSectionNavigation(
  sectionIds: readonly string[],
  rootId: string,
  enabled = true,
) {
  const firstSection = sectionIds[0] ?? "";
  const [activeSection, setActiveSection] = useState(firstSection);
  const activeSectionRef = useRef(firstSection);
  const sectionKey = sectionIds.join("|");

  useEffect(() => {
    if (!enabled) return;
    const ids = sectionKey ? sectionKey.split("|") : [];
    const root = document.getElementById(rootId);
    if (!root || !ids.length) return;

    let observer: IntersectionObserver | undefined;
    let observerReady = false;
    const setCurrentSection = (id: string) => {
      activeSectionRef.current = id;
      setActiveSection(id);
      if (window.location.hash === `#${id}`) return;
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}#${id}`,
      );
    };
    const scrollToHash = (behavior: ScrollBehavior) => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!ids.includes(id)) return;
      document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
      setCurrentSection(id);
    };
    const observeSections = () => {
      const sections = ids
        .map((id) => document.getElementById(id))
        .filter((section): section is HTMLElement => section !== null);
      if (sections.length !== ids.length || observerReady) return;

      observer = new IntersectionObserver(
        () => {
          const focusPoint = window.innerHeight * 0.32;
          const current =
            sections.find((section) => {
              const rect = section.getBoundingClientRect();
              return rect.top <= focusPoint && rect.bottom > focusPoint;
            }) ??
            sections
              .filter((section) => {
                const rect = section.getBoundingClientRect();
                return rect.bottom > 0 && rect.top < window.innerHeight;
              })
              .sort(
                (left, right) =>
                  Math.abs(left.getBoundingClientRect().top - focusPoint) -
                  Math.abs(right.getBoundingClientRect().top - focusPoint),
              )[0] ??
            sections[sections.length - 1];
          if (current && current.id !== activeSectionRef.current) setCurrentSection(current.id);
        },
        { rootMargin: "-25% 0px -65% 0px", threshold: 0 },
      );
      sections.forEach((section) => observer?.observe(section));
      observerReady = true;

      const hash = decodeURIComponent(window.location.hash.slice(1));
      const initialSection = ids.includes(hash) ? hash : firstSection;
      if (hash && ids.includes(hash)) {
        requestAnimationFrame(() => scrollToHash("auto"));
      } else {
        setCurrentSection(initialSection);
      }
    };

    const onPopState = () => scrollToHash("auto");
    const mutations = new MutationObserver(observeSections);
    mutations.observe(root, { childList: true, subtree: true });
    observeSections();
    window.addEventListener("popstate", onPopState);

    return () => {
      mutations.disconnect();
      observer?.disconnect();
      window.removeEventListener("popstate", onPopState);
    };
  }, [enabled, firstSection, rootId, sectionKey]);

  const scrollToSection = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    setActiveSection(id);
    activeSectionRef.current = id;
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}#${id}`,
    );
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return { activeSection, scrollToSection };
}
