import { useEffect, useState } from "react";

let pending;

export function loadCoursePricing() {
  if (!pending) {
    pending = fetch("/api/course-discounts/pricing", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("Could not check current course prices.");
      const pricing = await response.json();
      if (!pricing || typeof pricing.configured !== "boolean" || !pricing.courses) {
        throw new Error("Could not check current course prices.");
      }
      return pricing;
    }).finally(() => { pending = null; });
  }
  return pending;
}

export function useCoursePricing() {
  const [pricing, setPricing] = useState(null);
  useEffect(() => {
    let active = true;
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      loadCoursePricing().then(value => {
        if (!active) return;
        setPricing(value);
        if (value.nextChangeAt) {
          timer = setTimeout(refresh, Math.min(2147483647, Math.max(150, value.nextChangeAt - Date.now() + 100)));
        }
      }).catch(() => { if (active) setPricing(null); });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; clearTimeout(timer); window.removeEventListener("focus", refresh); };
  }, []);
  return pricing;
}

export function signupCoursePrice(pricing, program, level, linkedOffer = false, className = "") {
  const key = program + ":" + level;
  const selfStudy = pricing?.selfStudyCourses?.[key];
  if (selfStudy && selfStudy.className === className) return selfStudy;
  const row = pricing?.courses?.[key];
  if (!row) return null;
  return linkedOffer ? { ...row, total: row.original, percent: 0, endsAt: null } : row;
}

export function ghanaPriceDate(value) {
  return new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(value));
}
