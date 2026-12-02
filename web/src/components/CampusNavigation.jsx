import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./CampusNavigation.css";

const primaryItems = [
  { section: "course", label: "Course Book", icon: "▤" },
  { section: "music", label: "Music", icon: "♪" },
  { section: "games", label: "Games", icon: "◇" },
  { section: "results", label: "Results", icon: "◎" },
];

const otherItems = [
  { section: "attendance", label: "Attendance" },
  { section: "vocab", label: "Vocab" },
  { section: "books", label: "Books" },
  { section: "account", label: "Account" },
  { label: "Falowen Home", route: "/" },
];

export default function CampusNavigation({ allowedSections, mobile = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const primary = primaryItems.filter(({ section }) => allowedSections[section]);
  const other = otherItems.filter(({ section }) => !section || allowedSections[section]);
  const routeFor = ({ section, route }) => route || `/campus/${section}`;
  const isActive = ({ section }) => section && location.pathname.split("/")[2] === section &&
    (section !== "course" || new URLSearchParams(location.search).get("classMembers") !== "1");
  const itemClass = mobile ? "campus-mobile-bottom-nav__item" : "campus-primary-nav__item";

  return (
    <nav
      className={mobile ? "campus-mobile-bottom-nav" : "campus-primary-nav"}
      aria-label={mobile ? "Mobile campus navigation" : "Campus navigation"}
      style={mobile ? { gridTemplateColumns: `repeat(${primary.length + 1}, minmax(0, 1fr))` } : undefined}
    >
      {primary.map(item => (
        <button
          key={item.section}
          type="button"
          className={itemClass + (isActive(item) ? " is-active" : "")}
          aria-current={isActive(item) ? "page" : undefined}
          onClick={() => navigate(routeFor(item))}
        >
          {mobile && <span className="campus-mobile-bottom-nav__icon" aria-hidden="true">{item.icon}</span>}
          <span>{item.label}</span>
        </button>
      ))}
      <details className={"campus-other" + (mobile ? " campus-mobile-more" : "") + (other.some(isActive) ? " is-active" : "")}>
        <summary className={itemClass}>
          {mobile && <span className="campus-mobile-bottom-nav__icon" aria-hidden="true">•••</span>}
          <span>Other</span>
        </summary>
        <div className={mobile ? "campus-mobile-more__panel" : "campus-other__panel"}>
          {other.map(item => (
            <button
              key={routeFor(item)}
              type="button"
              className={isActive(item) ? "is-active" : undefined}
              aria-current={isActive(item) ? "page" : undefined}
              onClick={event => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                navigate(routeFor(item));
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </details>
    </nav>
  );
}
