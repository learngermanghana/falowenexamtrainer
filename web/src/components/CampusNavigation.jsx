import React, { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./CampusNavigation.css";

const navigationItems = [
  { section: "course", label: "Course Book", icon: "▤" },
  { section: "exams", label: "Exams Room", icon: "✎", route: "/exams/overview" },
  { section: "music", label: "Music", icon: "♪" },
  { section: "games", label: "Games", icon: "◇" },
  { section: "results", label: "Results", icon: "◎" },
  { section: "attendance", label: "Attendance", icon: "✓" },
  { section: "vocab", label: "Vocab", icon: "✦" },
  { section: "books", label: "Books", icon: "▥" },
  { section: "account", label: "Account", icon: "○" },
  { label: "Falowen Home", icon: "⌂", route: "/" },
];

const primarySections = new Set(["course", "music", "games", "results"]);

export default function CampusNavigation({ allowedSections, mobile = false }) {
  const navRef = useRef(null);
  // Study Buddy renders in a body portal. Include wrapped labels and iOS safe area.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!mobile || !nav) return undefined;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--campus-nav-height", nav.offsetHeight + "px");
    measure();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(nav, { box: "border-box" });
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--campus-nav-height");
    };
  }, [mobile]);

  const location = useLocation();
  const navigate = useNavigate();
  const items = navigationItems.filter(({ section }) => section ? allowedSections[section] : allowedSections.home !== false);
  const routeFor = ({ section, route }) => route || `/campus/${section}`;
  const isActive = ({ section }) => section === "exams" ? /^\/exams(?:\/|$)/.test(location.pathname)
    : section && location.pathname.split("/")[2] === section &&
      (section !== "course" || new URLSearchParams(location.search).get("classMembers") !== "1");
  const itemClass = mobile ? "campus-mobile-bottom-nav__item" : "campus-primary-nav__item";

  const moreRef = useRef(null);
  const primary = mobile ? items.filter(item => primarySections.has(item.section)) : items;
  const overflow = mobile ? items.filter(item => !primarySections.has(item.section)) : [];
  const count = primary.length + Number(overflow.length > 0);

  useLayoutEffect(() => {
    const dialog = moreRef.current;
    if (!dialog) return undefined;
    const close = () => dialog.close();
    const desktop = window.matchMedia?.("(min-width: 641px)");
    desktop?.addEventListener?.("change", close);
    return () => {
      desktop?.removeEventListener?.("change", close);
      close();
    };
  }, [mobile, location, overflow.length]);

  const renderItem = item => (
    <button
      key={routeFor(item)}
      type="button"
      className={itemClass + (isActive(item) ? " is-active" : "")}
      aria-current={isActive(item) ? "page" : undefined}
      onClick={() => {
        moreRef.current?.close();
        navigate(routeFor(item));
      }}
    >
      {mobile && <span className="campus-mobile-bottom-nav__icon" aria-hidden="true">{item.icon}</span>}
      <span>{item.label}</span>
    </button>
  );

  return (
    <>
      <nav
        ref={navRef}
        className={mobile ? "campus-mobile-bottom-nav" : "campus-primary-nav"}
        aria-label={mobile ? "Mobile campus navigation" : "Campus navigation"}
        style={mobile && count ? { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` } : undefined}
      >
        {primary.map(renderItem)}
        {overflow.length > 0 && (
          <button type="button" aria-haspopup="dialog"
            className={itemClass + (overflow.some(isActive) ? " is-active" : "")}
            onClick={() => moreRef.current.showModal()}>
            <span className="campus-mobile-bottom-nav__icon" aria-hidden="true">•••</span>
            <span>More</span>
          </button>
        )}
      </nav>
      {overflow.length > 0 && (
        <dialog ref={moreRef} className="campus-more" aria-label="More campus options"
          onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
          <div>
            <header>
              <strong>More</strong>
              <button type="button" onClick={() => moreRef.current.close()}>Close</button>
            </header>
            <div className="campus-more__items">{overflow.map(renderItem)}</div>
          </div>
        </dialog>
      )}
    </>
  );
}
