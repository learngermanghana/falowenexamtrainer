import { buildApplicationSupportMessage } from "../lib/applicationSupportMessage";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import SignUpPageLegacy from "./SignUpPageLegacy";
import { resolveUniversityInvitation } from "../lib/universityInvitations";
import LegalFooter from "./LegalFooter";
import { classCatalog } from "../data/classCatalog";
import {
  getPublicFunnelContext,
  rememberPublicFunnelContext,
  submitPublicLead,
  trackPublicFunnelEvent,
} from "../lib/publicFunnelTracking";

const DRAFT_KEY = "falowen:public-application-draft";
const MOUNT_ID = "falowen-application-resume-panel";

const MOBILE_INPUT_CSS = `
  .signup-page-mobile-safe input:not([type="checkbox"]):not([type="radio"]),
  .signup-page-mobile-safe textarea,
  .signup-page-mobile-safe select {
    color: #111827 !important;
    -webkit-text-fill-color: #111827 !important;
    caret-color: #111827 !important;
    background-color: #ffffff !important;
    opacity: 1 !important;
    font-size: 16px !important;
    line-height: 1.35 !important;
  }

  .signup-page-mobile-safe input:not([type="checkbox"]):not([type="radio"]),
  .signup-page-mobile-safe textarea {
    -webkit-user-select: text !important;
    user-select: text !important;
  }

  .signup-page-mobile-safe select {
    min-height: 48px !important;
  }

  .signup-page-mobile-safe input:not([type="checkbox"]):not([type="radio"])::placeholder,
  .signup-page-mobile-safe textarea::placeholder {
    color: #6b7280 !important;
    -webkit-text-fill-color: #6b7280 !important;
    opacity: 1 !important;
  }

  .signup-page-mobile-safe input:-webkit-autofill,
  .signup-page-mobile-safe input:-webkit-autofill:hover,
  .signup-page-mobile-safe input:-webkit-autofill:focus {
    -webkit-text-fill-color: #111827 !important;
    caret-color: #111827 !important;
    box-shadow: 0 0 0 1000px #ffffff inset !important;
  }

`;

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const readDraft = () => {
  try {
    return JSON.parse(window.localStorage.getItem(DRAFT_KEY) || "null");
  } catch (_error) {
    return null;
  }
};

const writeDraft = (value) => {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(value));
  } catch (_error) {}
};

const setControlValue = (control, value) => {
  if (!control || value === undefined || value === null || value === "") return;
  const prototype = Object.getPrototypeOf(control);
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (setter) setter.call(control, value);
  else control.value = value;
  control.dispatchEvent(
    new Event(control.tagName === "SELECT" ? "change" : "input", { bubbles: true })
  );
};

const setAttributes = (element, attributes = {}) => {
  if (!element) return;
  Object.entries(attributes).forEach(([name, value]) => {
    if (value === undefined || value === null) return;
    if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value));
  });
};

const applyMobileFieldEnhancements = (form) => {
  if (!form) return;
  form.setAttribute("autocomplete", "on");

  for (const [autocomplete, key] of [["given-name", "firstName"], ["additional-name", "middleName"], ["family-name", "lastName"]]) {
    setAttributes(form.querySelector(`[autocomplete="${autocomplete}"]`), {
      name: key, inputmode: "text", autocapitalize: "words", enterkeyhint: "next",
    });
  }

  const emailInput = form.querySelector('[autocomplete="email"]');
  setAttributes(emailInput, {
    name: "email",
    inputmode: "email",
    autocapitalize: "none",
    autocorrect: "off",
    spellcheck: "false",
    enterkeyhint: "next",
  });

  const passwordInputs = Array.from(
    form.querySelectorAll('input[autocomplete="new-password"]')
  );
  passwordInputs.forEach((input, index) => {
    setAttributes(input, {
      name: index === 0 ? "password" : "confirmPassword",
      autocapitalize: "none",
      autocorrect: "off",
      spellcheck: "false",
      enterkeyhint: "next",
    });
  });

  const phoneInput = form.querySelector('[autocomplete="tel"]');
  setAttributes(phoneInput, {
    name: "phone",
    inputmode: "tel",
    enterkeyhint: "next",
  });
  if (phoneInput && /^0176\b/.test(phoneInput.placeholder || "")) {
    phoneInput.placeholder = "024 123 4567 or +233 24 123 4567";
  }

  const addressInput = form.querySelector('[autocomplete="street-address"]');
  setAttributes(addressInput, {
    name: "address",
    autocapitalize: "words",
  });

  const locationInput = form.querySelector('[autocomplete="address-level2"]');
  setAttributes(locationInput, {
    name: "location",
    inputmode: "text",
    autocapitalize: "words",
    enterkeyhint: "next",
  });
  if (locationInput) locationInput.removeAttribute("placeholder");

  const emergencyInput = form.querySelector('[autocomplete="tel-national"]');
  setAttributes(emergencyInput, {
    name: "emergencyContactPhone",
    inputmode: "tel",
    enterkeyhint: "next",
  });
  if (emergencyInput && /^0176\b/.test(emergencyInput.placeholder || "")) {
    emergencyInput.placeholder = "024 987 6543 or +233 24 987 6543";
  }
};

const findLevelSelect = (form) =>
  form?.querySelector("#signup-selectedLevel") || Array.from(form?.querySelectorAll("select") || []).find((select) =>
    select.name !== "examLevel" && ["A1", "A2", "B1"].every((value) =>
      Array.from(select.options).some((option) => option.value === value)
    )
  );

const readFormDraft = (form) => ({
  program: form.elements.namedItem("program")?.value || "german",
  name: [
    form.querySelector('[autocomplete="given-name"]')?.value,
    form.querySelector('[autocomplete="additional-name"]')?.value,
    form.querySelector('[autocomplete="family-name"]')?.value,
  ].filter(Boolean).join(" "),
  firstName: form.querySelector('[autocomplete="given-name"]')?.value || "",
  middleName: form.querySelector('[autocomplete="additional-name"]')?.value || "",
  lastName: form.querySelector('[autocomplete="family-name"]')?.value || "",
  email: form.querySelector('[autocomplete="email"]')?.value || "",
  phone: form.querySelector('[autocomplete="tel"]')?.value || "",
  address: form.querySelector('[autocomplete="street-address"]')?.value || "",
  location: form.querySelector('[autocomplete="address-level2"]')?.value || "",
  countryCode: form.elements.namedItem("countryCode")?.value || "",
  examLevel: form.elements.namedItem("examLevel")?.value || "",
  courseType: form.elements.namedItem("courseType")?.value || "",
  professionalCourseId: form.elements.namedItem("professionalCourseId")?.value || "",
  emergencyContactPhone: form.querySelector('[autocomplete="tel-national"]')?.value || "",
  level: findLevelSelect(form)?.value || "",
  className: form.querySelector("#class-selection")?.value || "",
  paymentOption: form.querySelector("#initial-payment-amount")?.value || "",
  updatedAt: new Date().toISOString(),
});

const restoreDraft = (form, draft) => {
  if (!draft) return;
  setControlValue(form.querySelector('[autocomplete="given-name"]'), draft.firstName);
  setControlValue(form.querySelector('[autocomplete="additional-name"]'), draft.middleName);
  setControlValue(form.querySelector('[autocomplete="family-name"]'), draft.lastName);
  setControlValue(form.querySelector('[autocomplete="email"]'), draft.email);
  setControlValue(form.querySelector('[autocomplete="tel"]'), draft.phone);
  setControlValue(form.querySelector('[autocomplete="street-address"]'), draft.address);
  setControlValue(form.querySelector('[autocomplete="address-level2"]'), draft.location);
  setControlValue(
    form.querySelector('[autocomplete="tel-national"]'),
    draft.emergencyContactPhone
  );
  setControlValue(findLevelSelect(form), draft.level);
  setControlValue(form.querySelector("#class-selection"), draft.className);
  setControlValue(form.querySelector("#initial-payment-amount"), draft.paymentOption);
  // The course-type cards use native radios. The controlled initialDraft
  // already restores the selection; never write a value to a RadioNodeList.
};

const classNameFromQuery = () => {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("class");
  if (!requested) return "";
  const token = slugify(requested);
  const matchedClass = Object.keys(classCatalog).find((name) => {
    const details = classCatalog[name] || {};
    return slugify(name) === token || slugify(details.slug) === token;
  });
  if (matchedClass) return matchedClass;

  const enquiryMatch = token.match(/^(a1|a2|b1)-(?:next|upcoming)-live-class$/);
  return enquiryMatch ? `${enquiryMatch[1].toUpperCase()} Upcoming live class` : "";
};

const ResumePanel = ({ draft, rootRef }) => {
  const { t } = useTranslation();
  const [problem, setProblem] = useState("");
  const supportUrl = () => {
    const form = rootRef.current?.querySelector("form");
    const current = form ? readFormDraft(form) : draft;
    return `https://wa.me/233205706589?text=${encodeURIComponent(buildApplicationSupportMessage({
      ...current,
      step: form?.dataset.signupStep,
      error: form?.dataset.signupError,
      problem,
    }))}`;
  };
  const message = supportUrl().split("?text=")[1];

  return (
    <aside
      style={{
        border: "1px solid #bbf7d0",
        background: "#f0fdf4",
        borderRadius: 14,
        padding: 14,
        display: "grid",
        gap: 8,
        marginBottom: 12,
      }}
    >
      <strong>{t("uiLanguageFlow.resume.title")}</strong>
      <p style={{ margin: 0, color: "#475569", lineHeight: 1.55 }}>
        {t("uiLanguageFlow.resume.description")}
      </p>
      <label style={{ display: "grid", gap: 6 }}>
        {t("uiLanguageFlow.resume.help")}
        <textarea value={problem} onChange={(event) => setProblem(event.target.value)}
          maxLength={600} rows={2} placeholder={t("uiLanguageFlow.resume.placeholder")}
          style={{ padding: 10, border: "1px solid #cbd5e1", borderRadius: 8 }} />
      </label>
      <p style={{ margin: 0, color: "#475569", lineHeight: 1.55, fontSize: 13 }}>
        {t("uiLanguageFlow.resume.whatsappOptional")}
      </p>
      <a
        href={`https://wa.me/233205706589?text=${message}`}
        aria-label={t("uiLanguageFlow.resume.whatsapp")}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => {
          // Read at click time: draft autosave can lag behind typing, validation
          // errors and moving between steps.
          event.currentTarget.href = supportUrl();
          trackPublicFunnelEvent("incomplete_application_whatsapp_click", {
            level: findLevelSelect(rootRef.current?.querySelector("form"))?.value || draft?.level || "",
          });
        }}
        style={{
          width: "fit-content",
          padding: "9px 12px",
          borderRadius: 10,
          background: "#16a34a",
          color: "#fff",
          textDecoration: "none",
          fontWeight: 900,
        }}
      >
        {t("uiLanguageFlow.resume.whatsapp")}
      </a>
    </aside>
  );
};

export default function SignUpPage(props) {
  const rootRef = useRef(null);
  const restoredRef = useRef(false);
  const createdRef = useRef(false);
  const [mount, setMount] = useState(null);
  const [draft, setDraft] = useState(() =>
    typeof window === "undefined" ? null : readDraft()
  );

  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const level = params.get("level")?.toUpperCase();
    const selectedClass = classNameFromQuery();
    if (["A1", "A2", "B1", "B2", "C1"].includes(level)) {
      window.localStorage.setItem("exam-coach-level", level);
    }
    if (selectedClass) window.localStorage.setItem("exam-coach-class", selectedClass);
    rememberPublicFunnelContext({
      level: level || undefined,
      class: selectedClass || undefined,
      lastStage: "application",
    });
  }

  useEffect(() => {
    trackPublicFunnelEvent("application_view");
    const root = rootRef.current;
    if (!root) return undefined;

    let draftSaveTimer = null;

    const sync = () => {
      const form = root.querySelector("form");
      if (!form) return;

      applyMobileFieldEnhancements(form);

      let target = document.getElementById(MOUNT_ID);
      if (!target) {
        target = document.createElement("div");
        target.id = MOUNT_ID;
        form.insertAdjacentElement("beforebegin", target);
      }
      setMount((current) => (current === target ? current : target));

      if (!restoredRef.current) {
        restoredRef.current = true;
        const saved = readDraft();
        restoreDraft(form, saved);
        const params = new URLSearchParams(window.location.search);
        setControlValue(findLevelSelect(form), params.get("level")?.toUpperCase());
        setControlValue(form.querySelector("#class-selection"), classNameFromQuery());
      }
    };

    sync();
    const observer = new MutationObserver(() => {
      sync();
      const text = String(root.textContent || "");
      if (!createdRef.current && text.includes("Account created!")) {
        createdRef.current = true;
        window.localStorage.removeItem(DRAFT_KEY);
        setDraft(null);
        trackPublicFunnelEvent("account_created");
      }
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["name"] });

    const saveCurrentDraft = () => {
      const form = root.querySelector("form");
      if (!form) return;
      const next = readFormDraft(form);
      writeDraft(next);
      setDraft(next);
    };

    const queueDraftSave = (event) => {
      const form = event.target?.closest?.("form");
      if (!form || !root.contains(form)) return;

      window.clearTimeout(draftSaveTimer);
      draftSaveTimer = window.setTimeout(saveCurrentDraft, 180);
    };

    const handleSubmit = (event) => {
      const form = event.target;
      if (!form || !root.contains(form)) return;
      if (form.dataset.signupStep && form.dataset.signupStep !== "3") return;
      window.clearTimeout(draftSaveTimer);
      const next = readFormDraft(form);
      writeDraft(next);
      setDraft(next);
      // An attempted form submission is not a registered account.
      // The confirmed-registration lead is sent by handleAccountCreated only.
      trackPublicFunnelEvent("application_submit", {
        level: next.level,
        className: next.className,
      });
    };


    // Do not update React parent state during the native input event. On mobile,
    // doing so can reset controlled fields before the keyboard composition finishes.
    root.addEventListener("input", queueDraftSave);
    root.addEventListener("change", queueDraftSave);
    root.addEventListener("submit", handleSubmit, true);

    return () => {
      observer.disconnect();
      window.clearTimeout(draftSaveTimer);
      root.removeEventListener("input", queueDraftSave);
      root.removeEventListener("change", queueDraftSave);
      root.removeEventListener("submit", handleSubmit, true);
      document.getElementById(MOUNT_ID)?.remove();
    };
  }, []);

  const handleAccountCreated = (details = {}) => {
    if (createdRef.current) return;
    createdRef.current = true;
    window.localStorage.removeItem(DRAFT_KEY);
    setDraft(null);
    trackPublicFunnelEvent("account_created");
    // Do not label a failed submission as completed. This record is sent only
    // once both Firebase Authentication and Firestore profile creation succeed.
    // A no-cors lead request cannot prove remote storage success.
    void submitPublicLead({
      id: `application_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      source: "public-application",
      status: "registered",
      studentCode: details.studentCode,
      name: details.name,
      email: details.email,
      phone: details.phone,
      countryCode: details.countryCode || "",
      country: details.country || "",
      level: details.level,
      program: details.program,
      className: details.className,
      classSlug: slugify(details.className),
      courseType: details.courseType,
      paymentStatus: details.universityInvitation ? "exempt_pending" : "pending",
      registrationSource: details.registrationSource || "public-application",
      institutionId: details.institutionId || "",
      cohortId: details.cohortId || "",
      followUpCount: 0,
      nextFollowUpAt: "",
      attribution: getPublicFunnelContext(),
    }).catch(() => {});
  };

  // Respect explicit links from the German and Kiswahili About Us pathways.
  // A saved application draft is the fallback only when no language was requested.
  const programQuery = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("program");
  const invitationCode = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("invite");
  const universityInvitation = resolveUniversityInvitation(invitationCode);
  const initialProgram = universityInvitation ? "swahili" : (["german", "swahili"].includes(programQuery) ? programQuery : draft?.program);

  return (
    <div ref={rootRef} className="signup-page-mobile-safe">
      <style>{MOBILE_INPUT_CSS}</style>
      <SignUpPageLegacy key={universityInvitation?.code || "public-signup"} {...props} initialDraft={draft} initialProgram={initialProgram} invitationCode={universityInvitation?.code || ""} onAccountCreated={handleAccountCreated} />
      {mount && draft ? createPortal(<ResumePanel draft={draft} rootRef={rootRef} />, mount) : null}
      <LegalFooter />
    </div>
  );
}