import React, { useEffect } from "react";
import { useCoursePricing, ghanaPriceDate } from "../services/coursePricing";
import LandingPageSimple from "./LandingPageSimple";
import {
  rememberPublicFunnelContext,
  trackPublicFunnelEvent,
} from "../lib/publicFunnelTracking";

const HOMEPAGE_REVIEWS_SCRIPT_ID = "falowen-homepage-reviews-script";

export default function LandingPage(props) {
  const pricing = useCoursePricing();
  const offer = Object.values(pricing?.courses || {}).find(row => row.percent > 0);

  useEffect(() => {
    rememberPublicFunnelContext({
      lastStage: "landing",
      source: "homepage",
    });
    trackPublicFunnelEvent("landing_view");
  }, []);

  useEffect(() => {
    if (document.getElementById(HOMEPAGE_REVIEWS_SCRIPT_ID)) return undefined;

    const script = document.createElement("script");
    script.id = HOMEPAGE_REVIEWS_SCRIPT_ID;
    script.src = "/homepage-reviews.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      const injectedSection = document.getElementById("falowen-google-reviews");
      const injectedStyles = document.getElementById("falowen-google-reviews-styles");
      injectedSection?.remove();
      injectedStyles?.remove();
      script.remove();
    };
  }, []);

  return <>
    {offer && <aside aria-label="Falowen course promotion" style={{ background: "#d4f4e7", color: "#10362d", padding: "10px 16px", textAlign: "center" }}>
      <strong>{offer.percent}% off eligible new language course enrollments</strong>{" "}
      through {ghanaPriceDate(offer.endsAt)} Ghana time. <a href="/classes/">See course prices</a>
    </aside>}
    <LandingPageSimple {...props} />
  </>;
}
