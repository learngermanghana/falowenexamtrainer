import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { changeInterfaceLanguage } from "../i18n";
import { styles } from "../styles";
import { useAuth } from "../context/AuthContext";
import { ALLOWED_LEVELS } from "../context/ExamContext";
import { savePreferredLevel } from "../services/levelStorage";
import { rememberStudentCodeForEmail } from "../services/submissionService";
import { generateStudentCode } from "../services/studentCode";
import { classCatalog } from "../data/classCatalog";
import { findPublicClassName, loadPublicClasses, publicClassLabel } from "../services/publicClassCatalogService";
import { computeTuitionStatus, paystackLinkForLevel } from "../data/levelFees";
import { buildPaystackCheckoutLink } from "../lib/paystack";
import { auth } from "../firebase";
import { startTuitionPaystackCheckout } from "../lib/onboardingPaystackCheckout";
import { ghanaPriceDate, loadCoursePricing, signupCoursePrice, useCoursePricing } from "../services/coursePricing";
import { loadPreferredClass, savePreferredClass } from "../services/classSelectionStorage";
import TuitionStatusCard from "./TuitionStatusCard";
import { isFalowenIOS, isPaymentsEnabled } from "../lib/featureFlags";
import { useToast } from "../context/ToastContext";
import PasswordGuidance from "./PasswordGuidance";
import { formatCurrency } from "../lib/formatters";
import { useFalowenUsdGhsRate, indicativeCurrencyText } from "../lib/falowenFxRate";
import ProfessionalPrice from "./ProfessionalPrice";
import {professionalCatalogue} from "../data/professionalIndustries";
import "./SignupCourseChoices.css";
import { navigateSignupStep, signupStepOrder } from "../lib/signupStepOrder";
import { triggerInteractionFeedback } from "../services/interactionFeedback";
import { resolveUniversityInvitation } from "../lib/universityInvitations";
import {
  isFullName,
  signupNameIssue,
  normalizeEmail,
  normalizePersonName,
  normalizeWhitespace,
} from "../lib/signupDataQuality";
import { areSameContactNumber } from "../lib/signupContactValidation";
import { getCountryName, isValidCountryCode } from "../data/countries";
import CountryCombobox from "./CountryCombobox";
import { getCountryDialCode, getNationalPhonePlaceholder, phoneToE164, formatNationalPhone } from "../data/phoneCountries";
import { suggestEmailCorrection } from "../lib/signupEmailHints";
import SignupSupport from "./SignupSupport";
import { diagnostic, activeDiagnostic, errorCode, safeServerReference } from "../lib/applicationSupportMessage";

const COURSE_CHOICES = [
  {
    value: "full_course",
    title: "Language Courses (A1–C2)",
    description: "Learn German from A1 to C2 or Kiswahili at available levels. Choose your language and level, attend classes where available, and complete assignments.",
  },
  {
    value: "exam_preparation",
    title: "German Exam Preparation (A1–C2)",
    description: "Prepare for your German examination with mock exams and targeted practice.",
  },
  {
    value: "professional_german",
    title: "Professional German (A2–C1)",
    description: "Learn German for your career through industry-specific, self-paced courses.",
  },
];

const PHONE_SIGNUP_COPY = {
  en: { other:"Other course types", course:"Your course", fee:"Total tuition", chosen:"Choose how to start", pay:"Pay now", web:"Pay on the web", details:"Continue to account details", whatsapp:"Ask on WhatsApp", loading:"Checking course price…", pending:"Admissions will confirm the fee.", ends:"Offer ends", time:"Ghana time", verify:"Check tuition", nextPay:"Create account and continue to payment" },
  de: { other:"Weitere Kurstypen", course:"Dein Kurs", fee:"Gesamte Kursgebühr", chosen:"Wie möchtest du starten?", pay:"Jetzt zahlen", web:"Im Browser zahlen", details:"Weiter zu deinen Kontodaten", whatsapp:"Auf WhatsApp fragen", loading:"Kursgebühr wird geprüft…", pending:"Das Team bestätigt die Gebühr.", ends:"Angebot endet", time:"Ghana-Zeit", verify:"Kursgebühr prüfen", nextPay:"Konto erstellen und zur Zahlung" },
  fr: { other:"Autres types de cours", course:"Votre cours", fee:"Frais de cours", chosen:"Comment commencer ?", pay:"Payer maintenant", web:"Payer sur le site", details:"Continuer vers les informations du compte", whatsapp:"Écrire sur WhatsApp", loading:"Vérification du prix…", pending:"Les admissions confirmeront le tarif.", ends:"Fin de l’offre", time:"heure du Ghana", verify:"Vérifier les frais", nextPay:"Créer le compte et passer au paiement" },
  sw: { other:"Aina nyingine za kozi", course:"Kozi yako", fee:"Jumla ya ada", chosen:"Chagua jinsi ya kuanza", pay:"Lipa sasa", web:"Lipa kwenye tovuti", details:"Endelea na taarifa za akaunti", whatsapp:"Uliza kwenye WhatsApp", loading:"Tunaangalia ada ya kozi…", pending:"Timu ya udahili itathibitisha ada.", ends:"Ofa inaisha", time:"saa za Ghana", verify:"Angalia ada", nextPay:"Fungua akaunti na uendelee kulipa" },
};

const MIN_INITIAL_PAYMENT = 2000;

const ENQUIRY_LEVELS = new Set(["A1", "A2", "B1"]);

const signupQueryContext = () => {
  if (typeof window === "undefined") return { level: "", enquiry: false };
  const params = new URLSearchParams(window.location.search);
  const requestedClass = String(params.get("class") || "").trim().toLowerCase();
  const slugMatch = requestedClass.match(/^(a1|a2|b1)-(?:next|upcoming)-live-class$/);
  const queryLevel = String(params.get("level") || "").trim().toUpperCase();
  const level = ENQUIRY_LEVELS.has(queryLevel)
    ? queryLevel
    : slugMatch
      ? slugMatch[1].toUpperCase()
      : "";
  const enquiry = params.get("enquiry") === "1" || Boolean(slugMatch);
  return { level, enquiry };
};

const enquiryClassName = (level) =>
  ENQUIRY_LEVELS.has(level) ? `${level} Upcoming live class` : "";

const formatClassLabel = (className) => {
  const details = classCatalog[className];
  if (!details) return className;
  if (details.isSelfLearning || details.availability === "always") {
    return `${className} — self-learning (always available)`;
  }

  const startLabel = details.startDate
    ? new Date(details.startDate).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Schedule";

  const timeLabel = Array.isArray(details.schedule)
    ? details.schedule
        .map(({ day, startTime, endTime }) =>
          [day, startTime && ` ${startTime}`, endTime && `-${endTime}`]
            .filter(Boolean)
            .join("")
        )
        .join(" · ")
    : "";

  return timeLabel
    ? `${className} — starts ${startLabel} — ${timeLabel}`
    : `${className} — starts ${startLabel}`;
};

const staticClassOptions = (now) => Object.keys(classCatalog)
  .filter((className) => {
    const details = classCatalog[className];
    if (!details) return false;
    if (details.isSelfLearning || details.availability === "always") return true;
    if (!details.startDate) return false;
    const startDate = new Date(`${details.startDate}T00:00:00`);
    return startDate > now;
  })
  .map((className) => ({
    value: className,
    label: formatClassLabel(className),
    source: "static",
  }));

const SignUpPage = ({ onLogin, onBack, onAccountCreated, initialProgram, invitationCode = "", courseDiscount = null, initialDraft = null }) => {
  const { signup, authError, setAuthError } = useAuth();
  const { i18n, t } = useTranslation();
  const fxQuote = useFalowenUsdGhsRate();
  const locale = i18n.language;
  const formatMoney = useMemo(
    () => (value) => formatCurrency(value, { locale, maximumFractionDigits: 0 }),
    [locale]
  );
  const { showToast } = useToast();
  const paymentsEnabled = isPaymentsEnabled();
  const now = useMemo(() => new Date(), []);
  const [stepOrder] = useState(() => {
    const query = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
    return signupStepOrder({
      phone: typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 700px)").matches) && !isFalowenIOS(),
      specialEntry: invitationCode || courseDiscount || query.has("professionalCourseId") || query.get("courseType") === "exam_preparation",
      returningDraft: initialDraft?.email || initialDraft?.name || initialDraft?.courseType,
    });
  });
  const mobileCourseFirst = stepOrder[0] === 2;
  const mobileCopy = PHONE_SIGNUP_COPY[String(locale || "en").slice(0, 2)] || PHONE_SIGNUP_COPY.en;
  const [step, setStep] = useState(stepOrder[0]);
  const stepPosition = stepOrder.indexOf(step) + 1;
  const [showMobileCourseTypes, setShowMobileCourseTypes] = useState(false);
  const [aiAssessmentAccepted, setAiAssessmentAccepted] = useState(false);
  const stepHeadingRef = useRef(null);
  const originalNameParts = normalizeWhitespace(initialDraft?.name || "").split(" ").filter(Boolean);
  const [email, setEmail] = useState(initialDraft?.email || "");
  const [firstName, setFirstName] = useState(initialDraft?.firstName || originalNameParts[0] || "");
  const [middleName, setMiddleName] = useState(initialDraft?.middleName || originalNameParts.slice(1, -1).join(" ") || "");
  const [lastName, setLastName] = useState(initialDraft?.lastName || (originalNameParts.length > 1 ? originalNameParts[originalNameParts.length - 1] : ""));
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const name = normalizePersonName([firstName, middleName, lastName].filter(Boolean).join(" "));
  const suggestedEmail = suggestEmailCorrection(email);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const requestedSignup = useMemo(() => signupQueryContext(), []);
  const universityInvitation = useMemo(() => resolveUniversityInvitation(invitationCode), [invitationCode]);
  const [selectedProgram, setProgram] = useState(initialProgram === "swahili" ? "swahili" : "german");
  const [requestBothPrograms, setRequestBothPrograms] = useState(false);
  const program = universityInvitation?.program || courseDiscount?.program || selectedProgram;
  const isSwahili = program === "swahili";
  const additionalProgrammeInterest = requestBothPrograms && !universityInvitation && !courseDiscount
    ? (isSwahili ? "german" : "swahili") : "";
  const [germanLevel, setSelectedLevel] = useState(
    requestedSignup.level || (ALLOWED_LEVELS.includes(initialDraft?.level) ? initialDraft.level : "A1")
  );
  const [phone, setPhone] = useState(initialDraft?.phone || "");
  const [location, setLocation] = useState(initialDraft?.location || "");
  const [countryCode, setCountryCode] = useState(initialDraft?.countryCode || "");
  const [address, setAddress] = useState(initialDraft?.address || "");
  const [requestedProfessional] = useState(()=>{const id=typeof window==="undefined"?"":new URLSearchParams(window.location.search).get("professionalCourseId");return professionalCatalogue.some(c=>c.id===id)?id:"";});
  const [professionalCourseId,setProfessionalCourseId]=useState(()=>professionalCatalogue.some(c=>c.id===(requestedProfessional||initialDraft?.professionalCourseId))?(requestedProfessional||initialDraft?.professionalCourseId):"healthcare-de");
  const chosenProfessional=professionalCatalogue.find(c=>c.id===professionalCourseId);
  const requestedExamPreparation = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("courseType") === "exam_preparation";
  const [selectedCourseType, setCourseType] = useState(requestedProfessional ? "professional_german" : requestedExamPreparation ? "exam_preparation" : (initialDraft?.courseType || (mobileCourseFirst ? "full_course" : "")));
  const courseType = universityInvitation || courseDiscount ? "full_course" : selectedCourseType;
  const [examLevel, setExamLevel] = useState(initialDraft?.examLevel || requestedSignup.level || "A1");
  const professional = courseType === "professional_german";
  const examPreparation = courseType === "exam_preparation";
  const independentCourse = examPreparation || professional;
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(initialDraft?.emergencyContactPhone || "");
  const duplicateContactNumber = areSameContactNumber(phone, emergencyContactPhone, countryCode);
  const [germanPayment, setPaymentOption] = useState(["trial", "full", "part"].includes(initialDraft?.paymentOption) ? initialDraft.paymentOption : "trial");
  const [germanClass, setSelectedClass] = useState(initialDraft?.className || loadPreferredClass() || "");
  const selectedLevel = universityInvitation?.level || courseDiscount?.level || (isSwahili ? "A1" : germanLevel);
  const selectedClass = isSwahili ? "" : germanClass;
  const selfStudyRegistration = program === "german" &&
    ((selectedLevel === "B2" && selectedClass === "B2 Munich Klasse") ||
      (selectedLevel === "C1" && selectedClass === "C1 Self-learning"));
  const paymentOption = isSwahili || courseDiscount ? "trial" :
    selfStudyRegistration && germanPayment === "part" ? "full" : germanPayment;
  const availablePricing = useCoursePricing();
  const [reviewPricing, setReviewPricing] = useState(null);
  useEffect(() => { setReviewPricing(null); }, [availablePricing]);
  const pricing = reviewPricing ?? availablePricing;
  const [checkingPhonePrice, setCheckingPhonePrice] = useState(false);
  async function retryPhonePrice() {
    setCheckingPhonePrice(true);
    setAuthError("");
    try { setReviewPricing(await loadCoursePricing()); }
    catch (error) { setAuthError(error.message); }
    finally { setCheckingPhonePrice(false); }
  }
  const signupPrice = !independentCourse && !universityInvitation
    ? signupCoursePrice(pricing, program, selectedLevel, Boolean(courseDiscount), selectedClass) : null;
  const selfStudyPriceReady = !selfStudyRegistration || signupPrice?.className === selectedClass;
  const [publicClasses, setPublicClasses] = useState([]);
  const [publicClassesLoaded, setPublicClassesLoaded] = useState(false);
  const [classReload, setClassReload] = useState(0);
  const [classLoadFailed, setClassLoadFailed] = useState(false);
  const [registrationSlow, setRegistrationSlow] = useState(false);
  const supportHistory = useRef([]);
  const lastSupportAction = useRef("Not recorded");
  const supportContext = {step,program,level:professional ? (chosenProfessional?.level || "B1") : examPreparation ? examLevel : selectedLevel,className:selectedClass};
  const recordSupport = (code, fields=[], action=lastSupportAction.current, extra={}) => {
    const entry=diagnostic({...supportContext,code,fields,action,...extra});
    supportHistory.current=[...supportHistory.current.map(e=>e.status==="open"&&e.action===action?{...e,status:"superseded"}:e),{...entry,status:"open"}].slice(-10);
    return entry;
  };
  const resolveSupport = action => {supportHistory.current=supportHistory.current.map(e=>e.status==="open"&&e.action===action?{...e,status:"resolved"}:e);};
  useEffect(()=>{if(!loading){setRegistrationSlow(false);return;}const timer=setTimeout(()=>setRegistrationSlow(true),20000);return()=>clearTimeout(timer);},[loading]);
  const requestedClassApplied = useRef(false);
  const [hasConsented, setHasConsented] = useState(false);
  const [showConsentDetails, setShowConsentDetails] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const fieldRefs = useRef({});
  const [blurred, setBlurred] = useState({});
  const markBlurred = field => setBlurred(prev => ({ ...prev, [field]: true }));
  const nameIssues = { firstName: signupNameIssue(firstName), middleName: signupNameIssue(middleName), lastName: signupNameIssue(lastName) };
  const emailIssue = blurred.email && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "Enter a valid email address." : "";
  const passwordMatchIssue = confirmPassword && password !== confirmPassword ? "Passwords do not match." : "";
  const phoneIssue = phone.trim() && ( /[^+\d\s().-]/.test(phone) || (blurred.phone && countryCode && !phoneToE164(phone, countryCode))) ? t("signupDetails.phoneCountryInvalid") : "";
  const emergencyIssue = duplicateContactNumber ? t("signupDetails.emergencyMustDiffer") : emergencyContactPhone.trim() && (/[^+\d\s().-]/.test(emergencyContactPhone) || (blurred.emergencyContactPhone && countryCode && !phoneToE164(emergencyContactPhone, countryCode))) ? "Enter a valid emergency contact number." : "";
  const displayIssue = (field, live) => live || fieldErrors[field] || "";
  const fieldFeedback = (field, live) => { const issue = displayIssue(field, live); return issue ? <p id={`signup-${field}-issue`} aria-live="polite" style={styles.fieldError}>{issue}</p> : null; };
  const issueProps = (field, live) => ({ "aria-invalid": Boolean(displayIssue(field, live)), "aria-describedby": displayIssue(field, live) ? `signup-${field}-issue` : undefined });

  const consentHighlights = t("signupPage.consent.highlights", { returnObjects: true });

  useEffect(() => {
    let active = true;
    setPublicClassesLoaded(false);
    setClassLoadFailed(false);
    const timeout=setTimeout(()=>{if(active){active=false;setClassLoadFailed(true);setPublicClassesLoaded(true);}},15000);
    loadPublicClasses({onLiveUnavailable:()=>{if(active)setClassLoadFailed(true);}})
      .then((rows) => {
        if (!active) return;
        setPublicClasses(rows);
      })
      .catch(() => {if(active)setClassLoadFailed(true);})
      .finally(() => {
        clearTimeout(timeout);
        if (active) setPublicClassesLoaded(true);
      });
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [classReload]);

  const classOptions = useMemo(() => {
    const liveOptions = publicClasses.map((course) => ({
      value: course.title,
      label: publicClassLabel(course),
      source: "firestore",
      level: String(course.level || course.title?.split(" ")[0] || "").toUpperCase(),
      startDate: course.startDate || "",
      schedule: course.meetingDays || [],
      learningMode: course.city === "Online" || course.availability === "always" ? "Online" : "",
      isSelfLearning: course.availability === "always" || course.isSelfLearning === true,
    }));
    const liveTokens = new Set(liveOptions.map((option) => option.value));
    const fallbackOptions = staticClassOptions(now)
      .filter((option) => !liveTokens.has(option.value))
      .map((option) => {
        const details = classCatalog[option.value] || {};
        return {
          ...option,
          level: String(option.value.split(" ")[0] || "").toUpperCase(),
          startDate: details.startDate || "",
          schedule: details.schedule || [],
          learningMode: details.isSelfLearning || details.availability === "always" ? "Online" : "",
          isSelfLearning: details.isSelfLearning || details.availability === "always",
        };
      });
    const baseOptions = publicClassesLoaded ? [...liveOptions, ...fallbackOptions] : fallbackOptions;
    const hasRequestedLevel = requestedSignup.level
      ? baseOptions.some((option) => option.level === requestedSignup.level)
      : false;
    const enquiryOptions =
      requestedSignup.enquiry && requestedSignup.level && !hasRequestedLevel
        ? [{
            value: enquiryClassName(requestedSignup.level),
            label: `${requestedSignup.level} Upcoming live class — date to be announced`,
            source: "enquiry",
            level: requestedSignup.level,
            startDate: "",
            schedule: [],
            learningMode: "",
            isSelfLearning: false,
          }]
        : [];
    return [...baseOptions, ...enquiryOptions];
  }, [now, publicClasses, publicClassesLoaded, requestedSignup]);

  const filteredClassOptions = useMemo(
    () => classOptions.filter((option) => option.level === selectedLevel),
    [classOptions, selectedLevel]
  );

  const recommendedClass = filteredClassOptions.length === 1 ? filteredClassOptions[0].value : "";

  const classSelectionValid = filteredClassOptions.some(option => option.value === selectedClass);
  useEffect(() => {
    if (isSwahili || independentCourse || !publicClassesLoaded) return;
    const requested = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("class") : "";
    const requestedName = requested
      ? findPublicClassName(publicClasses, requested)
        || findPublicClassName(filteredClassOptions.map(option => ({ title: option.value })), requested)
      : "";
    const linked = !requestedClassApplied.current && filteredClassOptions.find(option => option.value === requestedName);
    requestedClassApplied.current = true;
    const next = linked?.value || (classSelectionValid ? selectedClass : recommendedClass);
    if (next !== selectedClass) setSelectedClass(next || "");
    if (next) setFieldErrors(prev => {
      if (!prev.selectedClass) return prev;
      const { selectedClass: ignored, ...remaining } = prev;
      return remaining;
    });
  }, [isSwahili, independentCourse, publicClassesLoaded, publicClasses, filteredClassOptions, classSelectionValid, selectedClass, recommendedClass]);

  const tuitionFeeForLevel = useMemo(
    () => signupPrice?.total ?? computeTuitionStatus({ level: selectedLevel, paidAmount: 0 }).tuitionFee,
    [selectedLevel, signupPrice?.total]
  );

  const inputStyle = { ...styles.textArea, minHeight: "auto", height: 46 };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const setFieldError = (field, message) => {
    setFieldErrors((prev) => ({ ...prev, [field]: message }));
  };

  const focusField = (field) => {
    const element = fieldRefs.current[field];
    if (!element) return;
    element.focus();
    if (typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const stepForField = (field) => ["name", "firstName", "middleName", "lastName", "nameConfirmed", "email", "password", "confirmPassword"].includes(field)
    ? 1 : ["selectedLevel", "courseType", "selectedClass", "initialPaymentAmount"].includes(field) ? 2 : 3;

  const showStepError = (issues) => {
    const first = Object.keys(issues)[0];
    if (!first) return false;
    recordSupport(issues.selectedClass ? "CLASS_REQUIRED" : "REQUIRED_FIELDS", Object.keys(issues), "Continue", {step:stepForField(first)});
    setFieldErrors(issues);
    setAuthError(issues[first]);
    setStep(stepForField(first));
    window.requestAnimationFrame(() => focusField(first));
    return true;
  };

  const accountIssues = () => {
    const issues = {};
    if (normalizePersonName(firstName).length < 2) issues.firstName = t("signupDetails.firstNameRequired");
    if (normalizePersonName(lastName).length < 2) issues.lastName = t("signupDetails.lastNameRequired");
    if (!isFullName(name) && !issues.firstName && !issues.lastName) issues.firstName = t("signupDetails.legalNameRequired");
    for (const [field, issue] of Object.entries(nameIssues)) if (issue) issues[field] = issue;
    if (!nameConfirmed) issues.nameConfirmed = t("signupDetails.confirmNameRequired");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) issues.email = "Enter a valid email address.";
    if (password.length < 8 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) issues.password = "Use at least 8 characters, including a letter and a number.";
    if (!confirmPassword || password !== confirmPassword) issues.confirmPassword = "Passwords do not match. Please check both fields.";
    return issues;
  };

  const continueStep = () => {
    lastSupportAction.current="Continue";
    const issues = step === 1 ? accountIssues() : {
      ...(!["full_course", "exam_preparation", "professional_german"].includes(courseType) ? { courseType: "Choose a course type." } : {}),
      ...(!independentCourse && !isSwahili && !classSelectionValid ? { selectedClass: "Choose a class that fits your schedule." } : {}),
    };
    if (showStepError(issues)) return;
    resolveSupport("Continue");
    setAuthError("");
    setFieldErrors({});
    setStep((current) => navigateSignupStep(stepOrder, current, 1));
  };

  useEffect(() => {
    if (stepHeadingRef.current) stepHeadingRef.current.focus();
  }, [step]);

  const interpretSignupError = (error) => {
    const code = error?.code || "";
    if (code === "auth/duplicate-review-required" || code === "auth/duplicate-check-unavailable") {
      return { field: null, message: error.message };
    }
    if (code.includes("email-already-in-use")) {
      return {
        field: "email",
        message: "That email is already registered. If you started this registration before, submit the same email and password to finish it. Otherwise, use Log in or Forgot password. Do not create another email account.",
      };
    }

    if (code === "auth/profile-creation-incomplete") {
      return { field: null, message: error.message };
    }
    if (code === "auth/student-code-conflict") {
      return { field: null, message: "We could not safely reserve a unique student code. Please contact admissions instead of submitting again." };
    }
    if (code.includes("invalid-email")) {
      return {
        field: "email",
        message: "This email looks invalid. Check for typos or try another address.",
      };
    }

    if (code.includes("weak-password")) {
      return {
        field: "password",
        message: "Password is too weak. Use at least 8 characters with a mix of letters and numbers.",
      };
    }

    if (code.includes("network-request-failed") || error?.message?.toLowerCase().includes("network")) {
      return {
        field: null,
        message: "We could not reach the signup service. Check your connection and try again.",
      };
    }

    return {
      field: null,
      message:
        "We couldn't create your account right now. Please try again in a moment or contact info@falowen.app for help.",
    };
  };

  const phoneTuition = (amount) => formatCurrency(amount, { locale, maximumFractionDigits: 2 });
  const initialPaymentAmount = paymentOption === "trial" ? 0 : paymentOption === "part" ? Math.min(MIN_INITIAL_PAYMENT, tuitionFeeForLevel) : tuitionFeeForLevel;

  const tuitionSummary = computeTuitionStatus({
    level: selectedLevel,
    paidAmount: 0,
    tuitionFee: signupPrice?.total,
  });

  const registrationChecks = [
    ["Official name and account details", Object.keys(accountIssues()).length === 0],
    ["Course and class", ["full_course", "exam_preparation", "professional_german"].includes(courseType) && (independentCourse || isSwahili || (publicClassesLoaded && classSelectionValid))],
    ...(!independentCourse ? [["Contact and address details", Boolean(isValidCountryCode(countryCode.toUpperCase()) && phoneToE164(phone, countryCode) && phoneToE164(emergencyContactPhone, countryCode) && !duplicateContactNumber && normalizeWhitespace(location) && normalizeWhitespace(address))]] : []),
    ["Terms and privacy consent", hasConsented],
  ];
  const registrationReady = registrationChecks.every(([, complete]) => complete);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step < 3) { continueStep(); return; }
    lastSupportAction.current="Create account";
    setAuthError("");
    setMessage("");
    setFieldErrors({});

    const numericInitialPayment = Number(initialPaymentAmount);
    const cleanedName = normalizePersonName(name);
    const cleanedEmail = normalizeEmail(email);
    const cleanedPhone = phoneToE164(phone, countryCode);
    const cleanedAddress = normalizeWhitespace(address);
    const cleanedLocation = normalizeWhitespace(location);
    const cleanedCountryCode = countryCode.toUpperCase();
    const cleanedEmergencyPhone = phoneToE164(emergencyContactPhone, countryCode);

    const validationIssues = accountIssues();

    if (!independentCourse && paymentOption !== "trial" && (initialPaymentAmount === "" || Number.isNaN(numericInitialPayment))) {
      validationIssues.initialPaymentAmount = `Enter a number without commas or spaces. You need at least ${formatMoney(
        MIN_INITIAL_PAYMENT
      )} to start a paid account.`;
    }

    if (!independentCourse && paymentOption !== "trial" && numericInitialPayment < 0) {
      validationIssues.initialPaymentAmount = "Initial payment cannot be negative. Remove the minus sign and try again.";
    }

    if (!independentCourse && paymentOption !== "trial" && (!numericInitialPayment || (numericInitialPayment < MIN_INITIAL_PAYMENT && paymentOption !== "full" && numericInitialPayment !== tuitionFeeForLevel))) {
      validationIssues.initialPaymentAmount = `Enter ${formatMoney(
        MIN_INITIAL_PAYMENT
      )} or more to reserve your class.`;
    }

    if (!isFullName(name)) {
      validationIssues.firstName ||= t("signupDetails.legalNameRequired");
    }

    if (!independentCourse && !isSwahili && !classSelectionValid) {
      validationIssues.selectedClass = "Pick a class to reserve your seat. If unsure, choose the closest option for now.";
    }

    if (!independentCourse) {
      if (!cleanedPhone) {
        validationIssues.phone = t("signupDetails.phoneCountryInvalid");
      }

      if (!cleanedAddress) {
        validationIssues.address = "Add your address so we can keep accurate records for your enrollment.";
      }

      if (!cleanedLocation) {
        validationIssues.location = "Add your city or town so we can keep accurate enrollment records.";
      }
      if (!isValidCountryCode(cleanedCountryCode)) {
        validationIssues.countryCode = t("signupDetails.countryRequired");
      }

      if (!cleanedEmergencyPhone) {
        validationIssues.emergencyContactPhone =
          "Add a valid emergency contact phone number (7–15 digits). This is required for safety.";
      } else if (duplicateContactNumber) {
        validationIssues.emergencyContactPhone = t("signupDetails.emergencyMustDiffer");
      }
    }

    if (!["full_course", "exam_preparation", "professional_german"].includes(courseType)) {
      validationIssues.courseType = "Choose a course type.";
    }

    if (password !== confirmPassword) {
      validationIssues.confirmPassword = "Passwords do not match. Re-enter both fields to continue.";
    }

    if (!hasConsented) {
      validationIssues.consent = "Agree to the terms and privacy policy to continue. You can open the summary above first.";
    }

    const validationMessages = Object.values(validationIssues);
    if (validationMessages.length) {
      recordSupport(validationIssues.selectedClass ? "CLASS_REQUIRED" : "REQUIRED_FIELDS",Object.keys(validationIssues),"Create account",{step:stepForField(Object.keys(validationIssues)[0])});
      setFieldErrors(validationIssues);
      const firstInvalidField = Object.keys(validationIssues)[0];
      if (firstInvalidField) {
        setStep(stepForField(firstInvalidField));
        window.requestAnimationFrame(() => focusField(firstInvalidField));
      }
      const summaryMessage = `${validationMessages[0]} Fix the highlighted fields, then submit again.`;
      setAuthError(summaryMessage);
      triggerInteractionFeedback({ sound: "error", vibratePattern: [120] });
      return;
    }

    setLoading(true);
    try {
      if (professional) {
        const receipt = await signup(cleanedEmail, password, { courseType, name: cleanedName, professionalCourseId, aiAssessmentAccepted });
        resolveSupport("Create account");
        onAccountCreated?.({studentCode:receipt.studentCode,name:cleanedName,email:cleanedEmail,level:"B1",className:"",courseType,program:"german"});
        window.location.assign("/campus/professional/checkout?courseId="+encodeURIComponent(professionalCourseId));
        return;
      }
      if (examPreparation) {
        const receipt = await signup(cleanedEmail, password, {
          courseType, name: cleanedName, level: examLevel, aiAssessmentAccepted,
        });
        resolveSupport("Create account");
        onAccountCreated?.({
          studentCode: receipt.studentCode, name: cleanedName, email: cleanedEmail,
          level: examLevel, className: "", courseType, program: "german",
        });
        window.location.assign(receipt.trial ? "/exams/mocks" : "/mock/payment");
        return;
      }
      let confirmedPricing = pricing;
      if (!universityInvitation) {
        try {
          confirmedPricing = await loadCoursePricing();
        } catch (error) {
          if (pricing?.configured || selfStudyRegistration) throw error;
        }
        const confirmedPrice = signupCoursePrice(confirmedPricing, program, selectedLevel, Boolean(courseDiscount), selectedClass);
        if (selfStudyRegistration && confirmedPrice?.className !== selectedClass) {
          throw new Error("Could not verify the current self-study fee. Try again before registering.");
        }
        const priorTotal = signupPrice?.total ?? (isSwahili ? null : tuitionFeeForLevel);
        const currentTotal = confirmedPrice?.total ?? (isSwahili ? null : computeTuitionStatus({ level: selectedLevel }).tuitionFee);
        if (currentTotal !== priorTotal || (confirmedPrice?.percent ?? 0) !== (signupPrice?.percent ?? 0)) {
          setReviewPricing(confirmedPricing);
          setAuthError("Course pricing changed. Review the current tuition before continuing.");
          setStep(2);
          return;
        }
      }
      const tuitionFee = isSwahili ? signupPrice?.total ?? null : tuitionSummary.tuitionFee;
      const managedPrice = (selfStudyRegistration || confirmedPricing?.configured) && !universityInvitation;
      const appliedPromotion = signupPrice?.percent > 0;
      // IMPORTANT: don't mark money as paid until the Paystack webhook confirms it.
      const intendedPaymentAmount = paymentOption === "trial"
        ? 0
        : Math.max(Number(numericInitialPayment) || 0, 0);
      const paidAmount = 0;
      const balanceDue = tuitionFee == null ? null : Math.max(Number(tuitionFee) || 0, 0);
      const paymentStatus = "pending";
      const studentCode = generateStudentCode({ name: cleanedName });
      // Store the base Paystack link, but create the actual checkout URL on-demand
      // via the backend so we can validate amounts and attach clear metadata.
      const paystackLink = isSwahili || managedPrice ? "" : paystackLinkForLevel(selectedLevel);
      const immediateCheckoutLink =
        paymentOption !== "trial" && paymentsEnabled && !managedPrice
          ? buildPaystackCheckoutLink({
              baseLink: paystackLink,
              amount: intendedPaymentAmount,
              redirectUrl: "https://www.falowen.app/payment-complete",
              metadata: {
                studentCode,
                email: cleanedEmail,
                level: selectedLevel,
                className: selectedClass,
                paymentChoice: paymentOption,
              },
              allowedRedirectOrigins: ["https://www.falowen.app"],
            })
          : "";

      const signupReceipt = await signup(cleanedEmail, password, {
        name: cleanedName,
        level: selectedLevel,
        studentCode,
        className: selectedClass,
        phone: cleanedPhone,
        firstName: normalizePersonName(firstName),
        middleName: normalizePersonName(middleName),
        lastName: normalizePersonName(lastName),
        certificateNameConfirmed: true,
        location: cleanedLocation,
        countryCode: cleanedCountryCode,
        country: getCountryName(cleanedCountryCode, "en"),
        address: cleanedAddress,
        courseType,
        emergencyContactPhone: cleanedEmergencyPhone,
        program,
        additionalProgrammeInterest,
        preferredInterfaceLanguage: String(i18n.resolvedLanguage || i18n.language || "en").slice(0, 2),
        initialPaymentAmount: paidAmount,
        tuitionFee,
        balanceDue,
        ...(appliedPromotion ? { signupPriceType: "promotion" } : {}),
        paymentStatus,
        paystackLink,
        paymentIntentAmount: intendedPaymentAmount || null,
        status: universityInvitation ? "registered" : "pending",
        trialStatus: universityInvitation ? "not_applicable" : "active",
        aiAssessmentAccepted,
        universityInvitationCode: universityInvitation?.code || "",
        contractStart: "",
        contractEnd: "",
        contractTermMonths: 0,
      });
      resolveSupport("Create account");
      if (signupReceipt?.pendingVerification) {
        const pendingMessage = "Registration received. Your details are saved and admissions will review them. Your seven-day trial will begin after approval. You do not need to register again.";
        setMessage(pendingMessage);
        showToast(pendingMessage, "success");
        return;
      }
      // Send the lead only AFTER the Auth account and student profile were both
      // confirmed. A failed attempt stays a draft, not a registered student.
      try {
        await onAccountCreated?.({
          studentCode: signupReceipt?.studentCode || studentCode,
          name: cleanedName, email: cleanedEmail, phone: cleanedPhone,
          countryCode: cleanedCountryCode,
          country: getCountryName(cleanedCountryCode, "en"),
          level: selectedLevel, className: selectedClass, courseType, program,
          universityInvitation: Boolean(universityInvitation),
          registrationSource: universityInvitation?.registrationSource || "",
          institutionId: universityInvitation?.institutionId || "",
          cohortId: universityInvitation?.cohortId || "",
        });
      } catch (eventError) {
        console.warn("Completed signup lead could not be recorded", eventError);
      }
      savePreferredLevel(selectedLevel);
      savePreferredClass(selectedClass);
      rememberStudentCodeForEmail(cleanedEmail, studentCode);
      const balanceText = balanceDue > 0 ? ` Your tuition balance is ${formatMoney(balanceDue)}.` : "";
      if (managedPrice && paymentsEnabled && paymentOption !== "trial") {
        try {
          const checkout = await startTuitionPaystackCheckout({
            amount: intendedPaymentAmount,
            studentProfile: { studentCode: signupReceipt?.studentCode || studentCode },
            idToken: await auth.currentUser?.getIdToken(),
          });
          window.location.assign(checkout);
          return;
        } catch {
          showToast("Account created. Open Account & Billing to retry checkout.", "warning");
        }
      }
      if (immediateCheckoutLink) {
        showToast("Account created. Opening secure Paystack checkout…", "success");
        window.location.assign(immediateCheckoutLink);
        return;
      }

      const amountCopy =
        paymentOption === "trial"
          ? "No payment was required to start your trial."
          : `You selected ${formatMoney(intendedPaymentAmount)} as your intended payment.`;
      const paymentInstruction = isSwahili ? "Open Campus to start your Kiswahili workbook." :
        paymentOption === "trial"
          ? "You can pay at any time from Account & Billing."
          : paymentsEnabled
            ? "Open Account & Billing to complete Paystack payment."
            : "Sign in on the web app and open Account & Billing to complete payment.";
      const successMessage = universityInvitation
        ? `Account created! Your student code is ${studentCode}. Your University of Hamburg Kiswahili A1 registration is awaiting instructor verification. No payment is required.`
        : `Account created! Your 7-day Falowen trial is active now. Your student code is ${studentCode}. ${amountCopy} ${paymentInstruction}${balanceText}`;
      setMessage(successMessage);
      showToast(universityInvitation ? "Registration received. Instructor verification is pending." : "Your 7-day trial is active. Start learning now.", "success");
      triggerInteractionFeedback({ sound: "success", vibratePattern: [60, 30, 80] });
    } catch (error) {
      console.error("signup_failed", { code: error?.code || "unknown", reason: error?.signupReason || "unknown" });
      const friendlyError = interpretSignupError(error);
      recordSupport(errorCode(error),friendlyError.field?[friendlyError.field]:[],"Create account",{step:friendlyError.field?stepForField(friendlyError.field):step,serverReference:safeServerReference(error?.supportReference)});
      if (friendlyError.field) {
        setFieldError(friendlyError.field, friendlyError.message);
        setStep(stepForField(friendlyError.field));
        window.requestAnimationFrame(() => focusField(friendlyError.field));
      }

      setAuthError(friendlyError.message);
      triggerInteractionFeedback({ sound: "error", vibratePattern: [120] });
    } finally {
      setLoading(false);
    }
  };

  const getSupportSnapshot = () => {
    const context=supportContext;
    const currentFields=step===1?Object.keys(accountIssues()):step===2?[...(!courseType?["courseType"]:[]),...(!independentCourse&&!isSwahili&&!classSelectionValid?["selectedClass"]:[])]:[...Object.keys(accountIssues()),...(!courseType?["courseType"]:[]),...(!independentCourse&&!isSwahili&&!classSelectionValid?["selectedClass"]:[]),...(!independentCourse?[...(!phoneToE164(phone,countryCode)?["phone"]:[]),...(!phoneToE164(emergencyContactPhone,countryCode)||duplicateContactNumber?["emergencyContactPhone"]:[]),...(!isValidCountryCode(countryCode.toUpperCase())?["countryCode"]:[]),...(!normalizeWhitespace(address)?["address"]:[]),...(!normalizeWhitespace(location)?["location"]:[])]:[]),...(!hasConsented?["consent"]:[])];
    supportHistory.current=supportHistory.current.map(e=>e.status==="open"&&!activeDiagnostic(e,context)?{...e,status:"outdated"}:e.status==="open"&&["REQUIRED_FIELDS","CLASS_REQUIRED"].includes(e.code)&&!e.fields.some(f=>currentFields.includes(f))?{...e,status:"resolved"}:e);
    const retained=supportHistory.current.slice().reverse().find(e=>e.status==="open"&&activeDiagnostic(e,context));
    const classRequired=step===2&&!independentCourse&&!isSwahili&&!classSelectionValid;
    const code=registrationSlow?"REGISTRATION_PENDING":typeof navigator!=="undefined"&&navigator.onLine===false?"NETWORK_ERROR":classRequired&&!publicClassesLoaded?"CLASS_LOADING":classRequired&&classLoadFailed?"CLASS_LOAD_FAILED":classRequired&&!filteredClassOptions.length?"NO_CLASSES":null;
    const entry=code?diagnostic({...context,code,fields:classRequired?["selectedClass"]:[],action:registrationSlow?"Create account":classRequired?"Load classes":lastSupportAction.current}):retained|| (currentFields.length?diagnostic({...context,code:currentFields.includes("selectedClass")?"CLASS_REQUIRED":"REQUIRED_FIELDS",fields:currentFields,action:lastSupportAction.current}):null);
    return {...context,name,lastAction:lastSupportAction.current,entry,history:supportHistory.current.filter(e=>Date.now()-e.at<=30*60*1000).slice(-10)};
  };
  return (
    <div style={{ ...styles.container, display: "grid", placeItems: "center" }}>
      <div
        style={{
          ...styles.card,
          width: "100%",
          maxWidth: 660,
          position: "relative",
          padding: 20,
          gap: 8,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <h2 style={{ ...styles.sectionTitle, marginBottom: 4 }}>{t("signupPage.title")}</h2>
          {onBack && (
            <button style={{ ...styles.secondaryButton, padding: "6px 12px" }} onClick={onBack}>
              {t("signupPage.backToOverview")}
            </button>
          )}
        </div>
        <label style={{ display: "grid", justifyItems: "start", gap: 4, color: "#374151", fontSize: 13 }}>
          {t("uiLanguageFlow.signupLanguageLabel")}
          <select
            aria-label={t("interfaceLanguage.ariaLabel")}
            value={String(i18n.resolvedLanguage || i18n.language || "en").slice(0, 2)}
            onChange={(event) => { void changeInterfaceLanguage(event.target.value); }}
            style={{ ...styles.select, maxWidth: 220 }}
          >
            {["en", "de", "fr", "sw"].map((code) => (
              <option key={code} value={code}>{t(`interfaceLanguages.${code}`)}</option>
            ))}
          </select>
        </label>
        <p style={{ ...styles.helperText, marginTop: -2 }}>
          {t("signup.interfaceNote", { program: t(`signup.programs.${program}`) })}
        </p>
        <div
          className={mobileCourseFirst ? "signup-course-first-decoration" : undefined}
          style={{
            borderRadius: 14,
            overflow: "hidden",
            marginBottom: 12,
            border: "1px solid #dbeafe",
            position: "relative",
            minHeight: 120,
            backgroundImage:
              "linear-gradient(120deg, rgba(30,64,175,0.9), rgba(56,189,248,0.82)), url('/learning-space-hero.svg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: "#fff",
            display: "flex",
            alignItems: "flex-end",
          }}
        >
          <div style={{ padding: 16, background: "linear-gradient(0deg, rgba(2,6,23,0.55), rgba(2,6,23,0.05))", width: "100%" }}>
            <p style={{ margin: 0, fontSize: 12, letterSpacing: 0.4, textTransform: "uppercase", opacity: 0.95 }}>
              {t("uiLanguageFlow.welcome")}
            </p>
            <h3 style={{ margin: "6px 0 4px", fontSize: 20, lineHeight: 1.25 }}>{t("uiLanguageFlow.motivation")}</h3>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, opacity: 0.95 }}>
              {universityInvitation ? t("uiLanguageFlow.universityIntro") : professional ? "Create your Professional German account." : examPreparation ? "Create a German exam preparation account." : isSwahili ? t("signup.swahiliTrial") : t("uiLanguageFlow.trialIntro")}
            </p>
          </div>
        </div>

        <SignupSupport getSnapshot={getSupportSnapshot} />
        {registrationSlow && <p role="alert">Registration is taking longer than expected. Keep this page open and use support if needed. Do not submit again while it is processing.</p>}
        {step===2 && !independentCourse && !isSwahili && classLoadFailed && <p role="alert">Live classes could not be loaded. <button type="button" onClick={()=>setClassReload(n=>n+1)}>Retry loading classes</button></p>}
        <form onSubmit={handleSubmit} noValidate data-signup-step={step} data-signup-error={authError} style={{ display: "grid", gap: 16 }}>
          <nav aria-label={t("uiLanguageFlow.progressLabel")}>
            <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {stepOrder.map((section, index) => <li key={section} aria-current={step === section ? "step" : undefined} style={{ borderTop: `4px solid ${stepPosition >= index + 1 ? "#2563eb" : "#e2e8f0"}`, paddingTop: 10, color: step === section ? "#1d4ed8" : "#64748b", fontSize: 13, fontWeight: step === section ? 700 : 500 }}>{index + 1}. {t("uiLanguageFlow.steps", { returnObjects: true })[section - 1]}</li>)}
            </ol>
          </nav>
          <div>
            <p style={{ margin: "0 0 6px", color: "#64748b", fontSize: 13 }}>{t("uiLanguageFlow.stepCount", { step: stepPosition })}</p>
            <h3 ref={stepHeadingRef} tabIndex={-1} style={{ margin: 0, color: "#0f172a", fontSize: 23 }}>{t("uiLanguageFlow.headings", { returnObjects: true })[step - 1]}</h3>
            <p style={{ margin: "8px 0 0", color: "#475569", lineHeight: 1.6 }}>{t("uiLanguageFlow.descriptions", { returnObjects: true })[step - 1]}</p>
          </div>
          <fieldset aria-label={t("uiLanguageFlow.steps", { returnObjects: true })[0]} disabled={step !== 1 || loading} hidden={step !== 1} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: step === 1 ? "grid" : "none", gap: 12 }}>
          <label htmlFor="signup-firstName" style={styles.label}>{t("signupDetails.firstName")}</label>
          <input type="text" required autoComplete="given-name" id="signup-firstName" name="firstName"
            ref={(element) => { fieldRefs.current.firstName = element; }}
            value={firstName} {...issueProps("firstName", nameIssues.firstName)} onChange={(event) => { setFirstName(event.target.value); setNameConfirmed(false); clearFieldError("firstName"); clearFieldError("nameConfirmed"); setAuthError(""); }}
            style={inputStyle} placeholder="Abigail" />
          {fieldFeedback("firstName", nameIssues.firstName)}

          <label htmlFor="signup-middleName" style={styles.label}>{t("signupDetails.middleName")}</label>
          <input type="text" autoComplete="additional-name" id="signup-middleName" name="middleName"
            ref={(element) => { fieldRefs.current.middleName = element; }}
            value={middleName} {...issueProps("middleName", nameIssues.middleName)} onChange={(event) => { setMiddleName(event.target.value); setNameConfirmed(false); clearFieldError("middleName"); clearFieldError("nameConfirmed"); setAuthError(""); }}
            style={inputStyle} placeholder={t("signupDetails.middleNameOptional")} />
          {fieldFeedback("middleName", nameIssues.middleName)}

          <label htmlFor="signup-lastName" style={styles.label}>{t("signupDetails.lastName")}</label>
          <input type="text" required autoComplete="family-name" id="signup-lastName" name="lastName"
            ref={(element) => { fieldRefs.current.lastName = element; }}
            value={lastName} {...issueProps("lastName", nameIssues.lastName)} onChange={(event) => { setLastName(event.target.value); setNameConfirmed(false); clearFieldError("lastName"); clearFieldError("nameConfirmed"); setAuthError(""); }}
            style={inputStyle} placeholder="Mensah" />
          {fieldFeedback("lastName", nameIssues.lastName)}

          <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: 12, display: "grid", gap: 7 }}>
            <span style={{ fontSize: 13, color: "#475569" }}>{t("signupDetails.certificatePreview")}</span>
            <strong style={{ fontSize: 17, color: "#0f172a" }}>{name || "—"}</strong>
            <label style={{ display: "flex", gap: 9, alignItems: "flex-start", color: "#334155", fontSize: 13 }}>
              <input type="checkbox" id="signup-nameConfirmed" checked={nameConfirmed}
                ref={(element) => { fieldRefs.current.nameConfirmed = element; }}
                onChange={(event) => { setNameConfirmed(event.target.checked); clearFieldError("nameConfirmed"); }} />
              {t("signupDetails.confirmOfficialName")}
            </label>
            {fieldErrors.nameConfirmed ? <p style={styles.fieldError}>{fieldErrors.nameConfirmed}</p> : null}
          </div>

          <label htmlFor="signup-email" style={styles.label}>{t("signupPage.fields.email")}</label>
          <input
            type="email"
            required
            autoComplete="email"
            id="signup-email"
            ref={(element) => {
              fieldRefs.current.email = element;
            }}
            value={email}
            {...issueProps("email", emailIssue)}
            onBlur={() => { markBlurred("email"); setEmail(current => normalizeEmail(current)); }}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
              setAuthError("");
            }}
            style={inputStyle}
            placeholder="you@example.com"
          />
          {fieldFeedback("email", emailIssue)}
          {suggestedEmail ? (
            <p style={{ ...styles.helperText, marginTop: -4 }}>
              {t("signupDetails.emailDidYouMean")} <strong>{suggestedEmail}</strong>{" "}
              <button type="button" onClick={() => { setEmail(suggestedEmail); clearFieldError("email"); }}
                style={{ color: "#1d4ed8", background: "none", border: 0, cursor: "pointer", textDecoration: "underline", fontWeight: 700 }}>
                {t("signupDetails.useSuggestedEmail")}
              </button>
            </p>
          ) : null}

          <label htmlFor="signup-password" style={styles.label}>{t("signupPage.fields.password")}</label>
          <div style={{ position: "relative" }}>
          <input
            type={showPasswords ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            id="signup-password"
            ref={(element) => {
              fieldRefs.current.password = element;
            }}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
              clearFieldError("confirmPassword");
              setAuthError("");
            }}
            style={{ ...inputStyle, width: "100%", paddingRight: 72 }}
            placeholder={t("signupDetails.passwordHint")}
          />
          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            aria-pressed={showPasswords}
            style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: 0, background: "transparent", color: "#1d4ed8", fontWeight: 700, cursor: "pointer", padding: "6px 8px" }}
          >
            {showPasswords ? t("authUi.hide") : t("authUi.show")}
          </button>
          </div>
          {fieldErrors.password ? <p style={styles.fieldError}>{fieldErrors.password}</p> : null}

          <PasswordGuidance password={password} />

          <label htmlFor="signup-confirmPassword" style={styles.label}>{t("signupPage.fields.confirmPassword")}</label>
          <div style={{ position: "relative" }}>
          <input
            type={showPasswords ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            id="signup-confirmPassword"
            ref={(element) => {
              fieldRefs.current.confirmPassword = element;
            }}
            value={confirmPassword}
            {...issueProps("confirmPassword", passwordMatchIssue)}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              clearFieldError("confirmPassword");
              setAuthError("");
            }}
            style={{ ...inputStyle, width: "100%", paddingRight: 72 }}
            placeholder={t("signupDetails.repeatPassword")}
          />
          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            aria-pressed={showPasswords}
            style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: 0, background: "transparent", color: "#1d4ed8", fontWeight: 700, cursor: "pointer", padding: "6px 8px" }}
          >
            {showPasswords ? "Hide" : "Show"}
          </button>
          </div>
          {fieldFeedback("confirmPassword", passwordMatchIssue)}

          </fieldset>
          <fieldset aria-label={t("uiLanguageFlow.steps", { returnObjects: true })[1]} disabled={step !== 2 || loading} hidden={step !== 2} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: step === 2 ? "grid" : "none", gap: 12 }}>
          {universityInvitation ? (
            <div data-university-invitation style={{ padding: 14, border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 12, display: "grid", gap: 5 }}>
              <strong>University of Hamburg · Kiswahili A1</strong>
              <span>{t("signupDetails.universityInstructor")}</span>
              <small>{t("signupDetails.universityDetails")}</small>
            </div>
          ) : null}
          {courseDiscount && <p style={styles.helperText}>{t("signupDetails.offerTuition")} <strong>{formatMoney(courseDiscount.total)}</strong> ({t("signupDetails.discountOff", { amount: formatMoney(courseDiscount.discount) })}). {t("signupDetails.offerContinue")}</p>}
          {mobileCourseFirst && <button type="button" className="signup-course-first-plain" aria-expanded={showMobileCourseTypes} aria-controls="signup-course-type-options" onClick={() => setShowMobileCourseTypes(current => !current)}>{mobileCopy.other}</button>}
          <fieldset id="signup-course-type-options" hidden={mobileCourseFirst && !showMobileCourseTypes} className="signup-course-choices" disabled={Boolean(universityInvitation || courseDiscount)} aria-invalid={Boolean(fieldErrors.courseType)} aria-describedby={fieldErrors.courseType ? "signup-course-type-error" : undefined}>
            <legend style={styles.label}>What would you like to study?</legend>
            {COURSE_CHOICES.map(({ value, title, description }, index) => (
              <label key={value} className="signup-course-choice" data-selected={courseType === value}>
                <input
                  type="radio"
                  name="courseType"
                  id={`signup-courseType-${value}`}
                  value={value}
                  checked={courseType === value}
                  required
                  aria-labelledby={`signup-course-title-${value}`}
                  aria-describedby={`signup-course-description-${value}`}
                  ref={index === 0 ? (element) => { fieldRefs.current.courseType = element; } : undefined}
                  onChange={(event) => { setCourseType(event.target.value); setFieldErrors({}); setAuthError(""); }}
                />
                <span className="signup-course-choice-copy">
                  <strong id={`signup-course-title-${value}`}>{title}</strong>
                  <span id={`signup-course-description-${value}`}>{description}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {fieldErrors.courseType && <p id="signup-course-type-error" style={styles.fieldError}>{fieldErrors.courseType}</p>}
          {courseType === "full_course" && !universityInvitation && !mobileCourseFirst && <p style={styles.helperText}>Tuition and enrolment apply to your selected level.</p>}
          {professional ? <>
            <label htmlFor="signup-professionalCourse" style={styles.label}>Professional course</label>
            <select id="signup-professionalCourse" name="professionalCourseId" value={professionalCourseId} onChange={e=>setProfessionalCourseId(e.target.value)} style={styles.select}>
              {professionalCatalogue.map(c=><option key={c.id} value={c.id}>{c.title} · {c.level}</option>)}
            </select>
            <ProfessionalPrice quote={fxQuote} /><p>{chosenProfessional?.preparedChapters} chapter(s) currently prepared, with workplace language, grammar, vocabulary and guided speaking. A final language assessment unlocks after passing all twelve chapters. Language practice only.</p>
            <p style={styles.helperText}>Self-paced language practice. No free trial, no class selection and no compulsory attendance. Full verified payment is required before learning. Checkout and current availability are confirmed in the professional campus.</p>
          </> : examPreparation ? <>
            <label htmlFor="signup-examLevel" style={styles.label}>German exam level</label>
            <select id="signup-examLevel" name="examLevel" required value={examLevel}
              onChange={(event) => setExamLevel(event.target.value)} style={styles.select}>
              {["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => <option key={level}>{level}</option>)}
            </select>
            <p style={styles.helperText}>Monthly exam access is available through the exam subscription checkout.</p>
          </> : <>
          <label htmlFor="signup-program" style={styles.label}>{t("signup.courseLanguage")}</label>
          <select id="signup-program" name="program" style={styles.select} value={program} disabled={Boolean(universityInvitation || courseDiscount)}
            onChange={(event) => { setProgram(event.target.value); setFieldErrors({}); setAuthError(""); }}>
            {!universityInvitation && courseDiscount?.program !== "swahili" && <option value="german">{t("signup.programs.german")}</option>}
            {courseDiscount?.program !== "german" && <option value="swahili">{t("signup.programs.swahili")}</option>}
          </select>
          {!universityInvitation && !courseDiscount && (
            <label style={{ ...styles.label, display: "flex", gap: 9, alignItems: "flex-start" }}>
              <input type="checkbox" checked={requestBothPrograms} onChange={(event) => setRequestBothPrograms(event.target.checked)} />
              <span>{t("enrollmentRequest.signupBoth", { course: t(`signup.programs.${isSwahili ? "german" : "swahili"}`) })}</span>
            </label>
          )}
          {requestBothPrograms && !universityInvitation && !courseDiscount && (
            <p style={styles.helperText} role="status">{t("enrollmentRequest.signupNotice")}</p>
          )}
          {!mobileCourseFirst && signupPrice?.percent > 0 && <p role="status" style={styles.helperText}>
            <strong>{signupPrice.percent}% off new course signup</strong>{" · "}
            <s>{formatMoney(signupPrice.original)}</s>{" "}<strong>{formatMoney(signupPrice.total)}</strong>
            {" · "}Ends {ghanaPriceDate(signupPrice.endsAt)} Ghana time. No code needed.
          </p>}
          {mobileCourseFirst && isSwahili && <section className="signup-phone-price" aria-label={mobileCopy.course}>
            <strong>{mobileCopy.course}: {t("signup.programs.swahili")} {selectedLevel}</strong>
            <span>{mobileCopy.fee}: {signupPrice ? <>{signupPrice.percent > 0 && <s>{phoneTuition(signupPrice.original)}</s>} <b>{phoneTuition(signupPrice.total)}</b></> : mobileCopy.pending}</span>
            {signupPrice?.percent > 0 && <span>{signupPrice.percent}% · {mobileCopy.ends} {ghanaPriceDate(signupPrice.endsAt)} ({mobileCopy.time})</span>}
          </section>}
          {isSwahili ? (
            universityInvitation ? null : <p style={styles.helperText}>{t("signup.swahiliTrial")}
              {!mobileCourseFirst && signupPrice && !signupPrice.percent && <> Tuition: <strong>{formatMoney(signupPrice.total)}</strong>.</>}
            </p>
          ) : <>
          <label htmlFor="signup-selectedLevel" style={styles.label}>{t("signupPage.fields.currentLevel")}</label>
          <select
            required
            id="signup-selectedLevel"
            disabled={Boolean(courseDiscount)}
            ref={(element) => {
              fieldRefs.current.selectedLevel = element;
            }}
            value={selectedLevel}
            onChange={(event) => {
              setSelectedLevel(event.target.value);
              setSelectedClass("");
              clearFieldError("selectedClass");
            }}
            style={styles.select}
          >
            {ALLOWED_LEVELS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: -2 }}>
            <p style={{ ...styles.helperText, margin: 0 }}>
              {t("signupDetails.matchedTasks")}
            </p>
            <a
              href="/placement-test"
              style={{ color: "#1d4ed8", fontWeight: 700, fontSize: 13, textDecoration: "none" }}
            >
              {t("signupDetails.placementLink")}
            </a>
          </div>

          <label htmlFor="class-selection" style={styles.label}>{t("signupPage.fields.classSelection")}</label>
          <select
            id="class-selection"
            value={selectedClass}
            ref={(element) => {
              fieldRefs.current.selectedClass = element;
            }}
            onChange={(event) => {
              setSelectedClass(event.target.value);
              clearFieldError("selectedClass");
              setAuthError("");
            }}
            style={styles.select}
            disabled={!publicClassesLoaded || !filteredClassOptions.length}
            aria-invalid={Boolean(fieldErrors.selectedClass)}
          >
            <option value="">{t("signupPage.options.chooseClass")}</option>
            {filteredClassOptions.map((classOption) => (
              <option key={classOption.value} value={classOption.value}>
                {classOption.label}
              </option>
            ))}
          </select>

          <div role="group" aria-label={t("signupDetails.chooseClass")} style={{ display: "grid", gap: 10 }}>
            {filteredClassOptions.filter(option => option.value === selectedClass).map((classOption) => {
              const selected = selectedClass === classOption.value;
              const scheduleText = (classOption.schedule || [])
                .map(({ day, startTime, endTime }) =>
                  [day, startTime && ` ${startTime}`, endTime && `-${endTime}`].filter(Boolean).join("")
                )
                .join(" · ");
              const startText = classOption.isSelfLearning
                ? t("signupDetails.startAnytime")
                : classOption.startDate
                  ? new Date(`${classOption.startDate}T00:00:00`).toLocaleDateString(i18n.language || "en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                   : t("signupDetails.scheduleAvailable");
              return (
                <button
                  key={classOption.value}
                  type="button"
                  onClick={() => {
                    setSelectedClass(classOption.value);
                    clearFieldError("selectedClass");
                    setAuthError("");
                  }}
                  aria-pressed={selected}
                  style={{
                    textAlign: "left",
                    border: selected ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: selected ? "#eff6ff" : "#fff",
                    borderRadius: 12,
                    padding: 14,
                    display: "grid",
                    gap: 7,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ color: "#0f172a" }}>✓ {classOption.value}</strong>
                    {recommendedClass === classOption.value ? (
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8" }}>{t("signupDetails.recommended")}</span>
                    ) : null}
                  </div>
                  <span style={{ color: "#475569", fontSize: 13 }}>
                    {classOption.isSelfLearning ? t("signupDetails.selfLearning") : t("signupDetails.starts", { date: startText })}
                  </span>
                  {scheduleText ? <span style={{ color: "#475569", fontSize: 13 }}>{scheduleText} · {t("signupDetails.ghanaTime")}</span> : null}
                  {classOption.learningMode ? (
                    <span style={{ color: "#64748b", fontSize: 12 }}>{classOption.learningMode}</span>
                  ) : null}
                </button>
              );
            })}
            {!filteredClassOptions.length && publicClassesLoaded ? (
              <div style={{ border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 12, padding: 12, color: "#92400e" }}>
                {t("signupDetails.noClass", { level: selectedLevel })}
              </div>
            ) : null}
          </div>
          {publicClassesLoaded && classSelectionValid ? <p role="status" style={{ color: "#166534", margin: 0 }}>Class selected: {selectedClass}</p> : null}
          {publicClassesLoaded && !filteredClassOptions.length ? <div style={{ display: "grid", gap: 8 }}><button type="button" style={styles.secondaryButton} onClick={() => setClassReload(value => value + 1)}>Refresh available classes</button><a href="mailto:info@falowen.app">Contact admissions for the next class</a></div> : null}
          {fieldErrors.selectedClass && !classSelectionValid ? <p style={styles.fieldError}>{fieldErrors.selectedClass}</p> : null}
          <p style={{ ...styles.helperText, marginTop: -2 }}>
            {t("signupDetails.chooseClassHelp", { level: selectedLevel })}
            {!publicClassesLoaded ? ` ${t("signupDetails.loadingClasses")}` : ""}
          </p>

          {selfStudyRegistration && <p style={styles.helperText}>Self-study · No live classes · Standard self-study fee, separate from class promotions.</p>}
          {mobileCourseFirst && <section className="signup-phone-price" aria-label={mobileCopy.course}>
            <strong>{mobileCopy.course}: {t("signup.programs.german")} {selectedLevel}{classSelectionValid ? " · " + selectedClass : ""}</strong>
            <span>{mobileCopy.fee}: {pricing && selfStudyPriceReady ? <>
              {signupPrice?.percent > 0 && <s>{phoneTuition(signupPrice.original)}</s>} <b>{phoneTuition(tuitionFeeForLevel)}</b>
            </> : <>{mobileCopy.loading} <button className="signup-course-first-plain" type="button" disabled={checkingPhonePrice} onClick={retryPhonePrice}>{mobileCopy.verify}</button></>}</span>
            {signupPrice?.percent > 0 && <span>{signupPrice.percent}% · {mobileCopy.ends} {ghanaPriceDate(signupPrice.endsAt)} ({mobileCopy.time})</span>}
          </section>}
          {mobileCourseFirst && !courseDiscount ? <section className="signup-phone-pay" aria-label={mobileCopy.chosen} ref={element => { fieldRefs.current.initialPaymentAmount = element?.querySelector("button"); }}>
            <strong>{mobileCopy.chosen}</strong>
            <div className="signup-phone-pay-choices">
              <button type="button" aria-pressed={paymentOption === "trial"} onClick={() => setPaymentOption("trial")}>{t("signupDetails.trialTitle")}</button>
              <button type="button" aria-pressed={paymentOption !== "trial"} disabled={!pricing || !selfStudyPriceReady || !(tuitionFeeForLevel > 0)} onClick={() => setPaymentOption("full")}>{paymentsEnabled ? mobileCopy.pay : mobileCopy.web}</button>
            </div>
            {paymentOption === "trial" ? <small>{t("signupDetails.trialDescription")}</small> : selfStudyPriceReady && <>
              {tuitionFeeForLevel <= MIN_INITIAL_PAYMENT && <small>{t("signupDetails.fullFeeTitle", { amount: phoneTuition(tuitionFeeForLevel) })}</small>}
              {tuitionFeeForLevel > MIN_INITIAL_PAYMENT && <div className="signup-phone-payment-method">
                <label><input type="radio" name="phonePaymentChoice" checked={paymentOption === "full"} onChange={() => setPaymentOption("full")} /> {t("signupDetails.fullFeeTitle", { amount: phoneTuition(tuitionFeeForLevel) })}</label>
                <label><input type="radio" name="phonePaymentChoice" checked={paymentOption === "part"} onChange={() => setPaymentOption("part")} /> {t("signupDetails.partFeeTitle", { amount: phoneTuition(MIN_INITIAL_PAYMENT) })}</label>
              </div>}
            </>}
            <a className="signup-phone-whatsapp" href="https://wa.me/233205706589">{mobileCopy.whatsapp}</a>
          </section> : !courseDiscount && !selfStudyPriceReady ? (
            <p role="status">{mobileCopy.loading} <button type="button" disabled={checkingPhonePrice} onClick={retryPhonePrice}>{mobileCopy.verify}</button></p>
          ) : !courseDiscount && <>
          <label style={styles.label}>{t("uiLanguageFlow.startOption")}</label>
          <div
            ref={(element) => {
              fieldRefs.current.initialPaymentAmount = element;
            }}
            style={{ display: "grid", gap: 10 }}
          >
            {[
              {
                value: "trial",
                title: t("signupDetails.trialTitle"),
                copy: t("signupDetails.trialDescription"),
              },
              {
                value: "full",
                title: t("signupDetails.fullFeeTitle", { amount: `${formatMoney(tuitionFeeForLevel)}${indicativeCurrencyText(tuitionFeeForLevel, fxQuote) ? ` (${indicativeCurrencyText(tuitionFeeForLevel, fxQuote)})` : ""}` }),
                copy: t("signupDetails.fullFeeDescription"),
              },
              {
                value: "part",
                title: t("signupDetails.partFeeTitle", { amount: `${formatMoney(MIN_INITIAL_PAYMENT)}${indicativeCurrencyText(MIN_INITIAL_PAYMENT, fxQuote) ? ` (${indicativeCurrencyText(MIN_INITIAL_PAYMENT, fxQuote)})` : ""}` }),
                copy: t("signupDetails.partFeeDescription"),
              },
            ].filter(option => option.value !== "part" || tuitionFeeForLevel > MIN_INITIAL_PAYMENT).map((option) => {
              const selected = paymentOption === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setPaymentOption(option.value);
                    clearFieldError("initialPaymentAmount");
                    setAuthError("");
                  }}
                  aria-pressed={selected}
                  style={{
                    textAlign: "left",
                    border: selected ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: selected ? "#eff6ff" : "#fff",
                    borderRadius: 12,
                    padding: 14,
                    cursor: "pointer",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <strong style={{ color: "#0f172a" }}>{option.title}</strong>
                  <span style={{ color: "#475569", fontSize: 13, lineHeight: 1.45 }}>{option.copy}</span>
                </button>
              );
            })}
          </div>
          <small>EUR and USD are indicative estimates only. Tuition and Paystack charges remain in GHS; card exchange rates may differ.</small>
          </>}
          <select
            id="initial-payment-amount"
            value={paymentOption}
            onChange={(event) => setPaymentOption(event.target.value)}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
            tabIndex={-1}
            aria-hidden="true"
          >
            <option value="trial">trial</option>
            <option value="full">full</option>
            <option value="part">part</option>
          </select>
          {fieldErrors.initialPaymentAmount ? (
            <p style={styles.fieldError}>{fieldErrors.initialPaymentAmount}</p>
          ) : null}

          {!mobileCourseFirst && !courseDiscount && <TuitionStatusCard
            level={selectedLevel}
            // This card is a preview only... actual payment is confirmed via Paystack webhook.
            paidAmount={0}
            balanceDue={tuitionSummary.tuitionFee}
            tuitionFee={tuitionSummary.tuitionFee}
            paystackLink={tuitionSummary.paystackLink}
            showPaymentAction={false}
            title={t("signupDetails.tuitionTitle")}
            description={t("signupDetails.tuitionDescription", { level: selectedLevel, amount: `${formatMoney(tuitionSummary.tuitionFee)}${indicativeCurrencyText(tuitionSummary.tuitionFee, fxQuote) ? ` (${indicativeCurrencyText(tuitionSummary.tuitionFee, fxQuote)})` : ""}` })}
          />}
          </>}
          </>}

          </fieldset>
          <fieldset aria-label={t("uiLanguageFlow.steps", { returnObjects: true })[2]} disabled={step !== 3 || loading} hidden={step !== 3} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: step === 3 ? "grid" : "none", gap: 12 }}>
          {!independentCourse && <>
          <label htmlFor="signup-country" style={styles.label}>{t("signupDetails.countryOfResidence")}</label>
          <CountryCombobox
            id="signup-country" label={t("signupDetails.countryOfResidence")}
            value={countryCode} locale={locale}
            onChange={(value) => { setCountryCode(value); clearFieldError("countryCode"); clearFieldError("phone"); clearFieldError("emergencyContactPhone"); setAuthError(""); }}
            inputRef={(element) => { fieldRefs.current.countryCode = element; }}
            inputStyle={inputStyle} error={fieldErrors.countryCode || ""}
            placeholder={t("signupDetails.searchCountry")}
          />
          {fieldErrors.countryCode ? <p style={styles.fieldError}>{fieldErrors.countryCode}</p> : null}
          <p style={{ ...styles.helperText, marginTop: -4 }}>{t("signupDetails.countryHelp")}</p>

          <label htmlFor="signup-phone" style={styles.label}>{t("signupPage.fields.phone")}</label>
          <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
            <span style={{ display: "flex", alignItems: "center", border: "1px solid #cbd5e1", background: "#f8fafc", padding: "0 12px", borderRadius: 10, whiteSpace: "nowrap", fontWeight: 700, color: "#334155" }}>
              {getCountryDialCode(countryCode) ? `+${getCountryDialCode(countryCode)}` : "+"}
            </span>
            <input type="tel" required autoComplete="tel" id="signup-phone"
              ref={(element) => { fieldRefs.current.phone = element; }}
              value={phone}
              {...issueProps("phone", phoneIssue)}
              onChange={(event) => { setPhone(event.target.value); clearFieldError("phone"); clearFieldError("emergencyContactPhone"); setAuthError(""); }}
              onBlur={() => { markBlurred("phone"); setPhone(current => /[^+\d\s().-]/.test(current) ? current : formatNationalPhone(current, countryCode)); }}
              style={{ ...inputStyle, flex: 1, minWidth: 0 }}
              placeholder={getNationalPhonePlaceholder(countryCode)}
            />
          </div>
          {fieldFeedback("phone", phoneIssue)}
          <p style={{ ...styles.helperText, marginTop: -4 }}>{t("signupDetails.phoneCountryHint")}</p>
          <p style={{ ...styles.helperText, marginTop: -4 }}>{t("signupDetails.phonePrivacy")}</p>

          <label htmlFor="signup-location" style={styles.label}>{t("signupDetails.cityOrTown")}</label>
          <input
            type="text"
            required
            autoComplete="address-level2"
            id="signup-location"
            ref={(element) => {
              fieldRefs.current.location = element;
            }}
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              clearFieldError("location");
            }}
            style={inputStyle}
            placeholder={t("signupDetails.cityPlaceholder")}
          />
          {fieldErrors.location ? <p style={styles.fieldError}>{fieldErrors.location}</p> : null}

          <label htmlFor="signup-address" style={styles.label}>{t("signupPage.fields.address")}</label>
          <textarea
            required
            autoComplete="street-address"
            id="signup-address"
            ref={(element) => {
              fieldRefs.current.address = element;
            }}
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              clearFieldError("address");
              setAuthError("");
            }}
            style={{ ...styles.textArea, minHeight: 80 }}
            placeholder={t("signupDetails.addressHint")}
          />
          {fieldErrors.address ? <p style={styles.fieldError}>{fieldErrors.address}</p> : null}

          <label htmlFor="signup-emergencyContactPhone" style={styles.label}>{t("signupPage.fields.emergencyContactPhone")}</label>
          <input
            type="tel"
            required
            autoComplete="tel-national"
            id="signup-emergencyContactPhone"
            ref={(element) => {
              fieldRefs.current.emergencyContactPhone = element;
            }}
            value={emergencyContactPhone}
            {...issueProps("emergencyContactPhone", emergencyIssue)}
            onBlur={() => { markBlurred("emergencyContactPhone"); setEmergencyContactPhone(current => /[^+\d\s().-]/.test(current) ? current : formatNationalPhone(current, countryCode)); }}
            onChange={(e) => {
              setEmergencyContactPhone(e.target.value);
              clearFieldError("emergencyContactPhone");
              setAuthError("");
            }}
            style={inputStyle}
            placeholder={getNationalPhonePlaceholder(countryCode)}
          />
          {fieldFeedback("emergencyContactPhone", emergencyIssue)}
          <p style={{ ...styles.helperText, marginTop: -4 }}>
            {t("signupDetails.duplicateProtectionNote")}
          </p>
          </>}

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#111827" }}>
            <input
              type="checkbox"
              checked={hasConsented}
              ref={(element) => {
                fieldRefs.current.consent = element;
              }}
              onChange={(event) => {
                setHasConsented(event.target.checked);
                clearFieldError("consent");
                setAuthError("");
              }}
              required
              style={{ width: 18, height: 18 }}
            />
            <span>
              {t("signupPage.consent.agreePrefix")}
              {" "}
              <a
                href="https://register.falowen.app/#terms-of-service"
                target="_blank"
                rel="noreferrer"
                style={{ color: "#1d4ed8", fontWeight: 600 }}
              >
                {t("uiLanguageFlow.terms")}
              </a>
              {" "}
              {t("signupPage.consent.and")}
              {" "}
              <a
                href="https://register.falowen.app/#privacy-policy"
                target="_blank"
                rel="noreferrer"
                style={{ color: "#1d4ed8", fontWeight: 600 }}
              >
                {t("uiLanguageFlow.privacy")}
              </a>
              {t("signupPage.consent.period")}
            </span>
          </label>
          {fieldErrors.consent ? <p style={styles.fieldError}>{fieldErrors.consent}</p> : null}
          <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 14 }}>
            <input type="checkbox" checked={aiAssessmentAccepted} onChange={event => setAiAssessmentAccepted(event.target.checked)} style={{ width:18, height:18 }} />
            <span><strong>AI permission (optional)</strong><br />I allow Falowen to share my answers, questions, recordings and transcripts with OpenAI for automatic assessment and learning assistance. I can accept later or withdraw permission under Account → AI permission. AI-dependent submissions require this permission. <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy policy</a></span>
          </label>
          <div style={{ marginLeft: 26, marginTop: 6, color: "#4b5563", fontSize: 13 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontWeight: 600 }}>{t("signupPage.consent.keyPoints")}</strong>
              <button
                type="button"
                onClick={() => setShowConsentDetails(true)}
                style={{
                  ...styles.secondaryButton,
                  padding: "4px 10px",
                  fontSize: 12,
                  height: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {t("signupPage.consent.viewSummary")}
              </button>
            </div>
            <ul style={{ marginTop: 6, paddingLeft: 18, lineHeight: 1.5 }}>
              {consentHighlights.slice(0, 2).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p style={{ marginTop: 4 }}>
              {t("signupPage.consent.fullDetails")}
            </p>
          </div>

          </fieldset>
          <div style={{ display: "flex", gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
            {stepPosition > 1 ? <button type="button" style={styles.secondaryButton} disabled={loading} onClick={() => { setAuthError(""); setStep((current) => navigateSignupStep(stepOrder, current, -1)); }}>{t("uiLanguageFlow.back")}</button> : null}
            {step < 3 ? <button type="submit" style={{ ...styles.primaryButton, flex: 1 }} disabled={loading || (step === 2 && !independentCourse && !isSwahili && !publicClassesLoaded)}>{mobileCourseFirst ? (step === 2 ? mobileCopy.details : t("uiLanguageFlow.continueContact")) : (step === 1 ? t("uiLanguageFlow.continueLearning") : t("uiLanguageFlow.continueContact"))} →</button> : null}
          </div>
          {step === 3 ? <>
          <section aria-label="Registration review" style={{ border: "1px solid #cbd5e1", borderRadius: 12, padding: 14, display: "grid", gap: 8 }}>
            <strong>Review your registration</strong>
            <span>{name} · {professional ? "Professional German · "+chosenProfessional?.title+" "+chosenProfessional?.level : `${isSwahili ? "Kiswahili" : "German"} · ${examPreparation ? examLevel : selectedLevel}`}</span>
            {!independentCourse && !isSwahili && <span>Class: {classSelectionValid ? selectedClass : "Not selected"}</span>}
            {professional && <><ProfessionalPrice quote={fxQuote} /><span>Paid self-learning · No free trial · Access locked until payment is verified</span></>}
            {!independentCourse && <span>{universityInvitation ? "Complimentary registration" : paymentOption === "trial" ? "7-day free trial · No payment today" : `Selected payment: ${formatMoney(initialPaymentAmount)}`}</span>}
            {registrationChecks.map(([label, complete]) => <span key={label} style={{ color: complete ? "#166534" : "#475569" }}>{complete ? "✓" : "○"} {label}</span>)}
            {!registrationReady && <small>Complete the remaining requirements before creating your account. Select Create account to see which fields need attention.</small>}
          </section>
          <button style={{ ...styles.primaryButton, opacity: registrationReady ? 1 : 0.65 }} type="submit" disabled={loading}>
            {loading ? t("signupPage.actions.creating") : professional ? "Create professional account" : examPreparation ? "Create exam account" : universityInvitation ? t("uiLanguageFlow.registerComplimentary") : mobileCourseFirst && paymentOption !== "trial" && paymentsEnabled ? mobileCopy.nextPay : t("uiLanguageFlow.createTrial")}
          </button>
          <p style={{ ...styles.helperText, margin: "-4px 0 0", textAlign: "center" }}>
            {professional ? "Your account will open the professional enrollment page. Lessons remain locked until full payment is verified." : examPreparation ? "You can review exam access after signup." : universityInvitation ? t("uiLanguageFlow.universityNote") : isSwahili ? t("signup.swahiliTrial") : t("uiLanguageFlow.trialNote")}
          </p>
          </> : null}
        </form>

        {showConsentDetails && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              zIndex: 20,
            }}
            role="dialog"
            aria-modal="true"
            aria-label={t("signupPage.consent.dialogAria")}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 12,
                maxWidth: 520,
                width: "100%",
                boxShadow: "0 10px 35px rgba(0,0,0,0.12)",
                padding: 20,
                color: "#111827",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t("signupPage.consent.dialogTitle")}</h3>
                <button
                  type="button"
                  onClick={() => setShowConsentDetails(false)}
                  style={{ ...styles.secondaryButton, padding: "6px 12px", fontSize: 12 }}
                >
                  {t("signupPage.actions.close")}
                </button>
              </div>
              <p style={{ marginTop: 12, marginBottom: 10 }}>
                {t("signupPage.consent.dialogIntro")}
              </p>
              <ul style={{ marginTop: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                {consentHighlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p style={{ marginTop: 10, color: "#4b5563" }}>
                {t("signupPage.consent.readFull")}
                {" "}
                <a
                  href="https://register.falowen.app/#terms-of-service"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#1d4ed8", fontWeight: 600 }}
                >
                  {t("uiLanguageFlow.terms")}
                </a>
                {" "}
                {t("signupPage.consent.and")}
                {" "}
                <a
                  href="https://register.falowen.app/#privacy-policy"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#1d4ed8", fontWeight: 600 }}
                >
                  {t("uiLanguageFlow.privacy")}
                </a>
                {" "}
                {t("signupPage.consent.withoutLosingProgress")}
              </p>
            </div>
          </div>
        )}

        {authError && <div role="alert" style={styles.errorBox}>{authError}</div>}
        {message && (
          <div style={{ ...styles.errorBox, background: "#ecfdf3", color: "#166534", borderColor: "#22c55e", display: "grid", gap: 12 }}>
            <strong style={{ fontSize: 16 }}>{t("uiLanguageFlow.ready")}</strong>
            <span>{message}</span>
            <button
              type="button"
              onClick={() => { window.location.href = "/campus"; }}
              style={{ ...styles.primaryButton, width: "100%" }}
            >
              {t("uiLanguageFlow.start")}
            </button>
          </div>
        )}

        <div style={{ marginTop: 10, fontSize: 13, color: "#4b5563" }}>
          {t("signupPage.alreadyRegistered")} {" "}
          <button
            type="button"
            onClick={onLogin}
            style={{ ...styles.secondaryButton, padding: "6px 12px" }}
          >
            {t("signupPage.actions.goToLogin")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;
