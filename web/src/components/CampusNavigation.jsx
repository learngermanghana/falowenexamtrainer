import React from "react";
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

export default function CampusNavigation({ allowedSections, mobile = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const items = navigationItems.filter(({ section }) => section ? allowedSections[section] : allowedSections.home !== false);
  const routeFor = ({ section, route }) => route || `/campus/${section}`;
  const isActive = ({ section }) => section === "exams" ? /^\/exams(?:\/|$)/.test(location.pathname)
    : section && location.pathname.split("/")[2] === section &&
      (section !== "course" || new URLSearchParams(location.search).get("classMembers") !== "1");
  const itemClass = mobile ? "campus-mobile-bottom-nav__item" : "campus-primary-nav__item";

  return (
    <nav
      className={mobile ? "campus-mobile-bottom-nav" + (items.length > 5 ? " campus-mobile-bottom-nav--two-rows" : "") : "campus-primary-nav"}
      aria-label={mobile ? "Mobile campus navigation" : "Campus navigation"}
      style={mobile ? { gridTemplateColumns: `repeat(${Math.min(items.length, 5)}, minmax(0, 1fr))` } : undefined}
    >
      {items.map(item => (
        <button
          key={routeFor(item)}
          type="button"
          className={itemClass + (isActive(item) ? " is-active" : "")}
          aria-current={isActive(item) ? "page" : undefined}
          onClick={() => navigate(routeFor(item))}
        >
          {mobile && <span className="campus-mobile-bottom-nav__icon" aria-hidden="true">{item.icon}</span>}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
