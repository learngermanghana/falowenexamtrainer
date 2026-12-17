const admin = require("firebase-admin");
const { readCoursePricing, presentPricing, selectRegistrationCoursePrice } = require("../coursePricing");

const TUITION = { A1: 3000, A2: 3000, B1: 3000, B2: 3000, C1: 3000 };
const SESSIONS = { A1: 24, A2: 28, B1: 28, B2: 28, C1: 28 };
const MINUTES = { A1: 60, A2: 90, B1: 90, B2: 60, C1: 60 };
const HIGHLIGHTS = {
  A1: ["Beginner German foundation", "Live class plus assignment support", "Falowen app access"],
  A2: ["Everyday German communication", "Speaking, writing, listening, and reading practice", "Falowen app support"],
  B1: ["Exam-focused learning path", "Grammar plus workbook structure", "Tutor guidance"],
  B2: ["Flexible higher-level German", "AI-supported practice", "Tutor support by email"],
  C1: ["Advanced German communication", "Independent practice with support", "Professional-level writing and speaking"],
};
const DAYS = { sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday" };
const CLOSED_STATUSES = new Set(["draft", "graduated", "archived", "inactive", "cancelled", "canceled"]);

function slugify(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function dateOnly(value) {
  if (!value) return "";
  if (typeof value?.toDate === "function") return value.toDate().toISOString().slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

function publicStatus(data, startDate, endDate) {
  const rawStatus = String(data.status || "").trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const isRunningNow = Boolean(startDate && startDate <= today && (!endDate || endDate >= today));

  // Falowen Admin uses both "active" and "ongoing" for a class in progress.
  // Older records can also remain "upcoming" after their start date, so use
  // the actual date range as the final source of truth when the record is open.
  if (
    !CLOSED_STATUSES.has(rawStatus) &&
    data.active !== false &&
    (["active", "ongoing"].includes(rawStatus) || isRunningNow)
  ) {
    return "active";
  }

  return rawStatus || "upcoming";
}

function addMinutes(time, duration) {
  const [hour, minute] = String(time || "00:00").split(":").map(Number);
  const total = hour * 60 + minute + Number(duration || 60);
  return `${String(Math.floor((total % 1440) / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function cityFromName(name) {
  return String(name || "").replace(/^\s*(A1|A2|B1|B2|C1|C2)\s+/i, "").replace(/\s+Klasse\s*$/i, "").trim() || "Accra";
}

function meetingDays(data, level) {
  const rules = Array.isArray(data.scheduleRules) ? data.scheduleRules : [];
  return rules.map((rule) => {
    const short = String(rule.day || rule.weekday || "").slice(0, 3).toLowerCase();
    const startTime = String(rule.startTime || rule.time || "");
    const duration = Number(rule.durationMinutes || MINUTES[level] || 60);
    return { day: DAYS[short] || rule.day, startTime, endTime: addMinutes(startTime, duration) };
  }).filter((rule) => rule.day && /^\d{2}:\d{2}$/.test(rule.startTime));
}

function scheduleUrl(data, level, startDate, meetings) {
  if (data.scheduleUrl) return data.scheduleUrl;
  if (!startDate || !meetings.length) return "";
  const params = new URLSearchParams({
    level,
    startDate,
    defaultWeekdays: meetings.map((item) => item.day).join(","),
    holidayDates: "",
    useAdvancedWeekdays: "false",
    weekDaysMap: "{}",
  });
  return `https://admin.falowen.app/course-schedule/public?${params.toString()}`;
}

function isPrivateClassRecord(data = {}) {
  return Boolean(data.private || data.invitationOnly || data.inviteOnly || data.isPrivate || data.institutionOnly || data.institutionId || data.universityInvitationCode ||
    /^(private|invite|invitation|invitation-only)$/i.test(String(data.visibility || "")));
}

function publicClass(snapshot) {
  const data = snapshot.data() || {};
  const swahili = /^(swahili|kiswahili)$/i.test(String(data.language || ""));
  const level = String(data.levelId || data.level || "A1").toUpperCase();
  const title = String(data.name || data.className || data.classId || data.title || `${level} Klasse`).trim();
  const slug = String(data.slug || slugify(title));
  const meetings = meetingDays(data, level);
  const startDate = dateOnly(data.startDate);
  const endDate = dateOnly(data.endDate);
  const firstRuleDuration = Number(data.scheduleRules?.[0]?.durationMinutes || 0);
  return {
    id: snapshot.id,
    slug,
    classUrl: swahili ? `/classes/#${slug}` : String(data.classUrl || `/classes/${slug}`),
    title,
    language: swahili ? "Swahili" : data.language || "German",
    level,
    city: String(data.city || (swahili ? "" : cityFromName(title))),
    location: String(data.location || ""),
    mapsUrl: String(data.mapsUrl || ""),
    format: String(data.format || ""),
    timezone: String(data.timezone || "Africa/Accra"),
    startDate,
    orientationDate: dateOnly(data.orientationDate || startDate),
    endDate,
    totalSessions: Number(data.generatedSessionCount || data.totalSessions || (swahili ? 0 : SESSIONS[level] || 24)),
    sessionMinutes: Number(data.sessionMinutes || firstRuleDuration || MINUTES[level] || 60),
    tuitionGhs: Number(TUITION[level] || data.tuitionGhs || 3000),
    meetingDays: meetings,
    scheduleUrl: swahili ? "" : scheduleUrl(data, level, startDate, meetings),
    highlights: Array.isArray(data.highlights) && data.highlights.length ? data.highlights : swahili ? [] : HIGHLIGHTS[level] || [],
    status: publicStatus(data, startDate, endDate),
    publicVisible: !isPrivateClassRecord(data) && data.publicVisible !== false && (!swahili || data.generationStatus === "complete"),
    registrationOpen: data.registrationOpen !== false,
  };
}

function isOpenPublicClass(course, today = new Date().toISOString().slice(0, 10)) {
  if (!course.publicVisible || !course.registrationOpen || CLOSED_STATUSES.has(course.status) || !course.startDate) return false;
  return course.status === "active" ? !course.endDate || course.endDate >= today : course.startDate >= today;
}

// Shared public projection for the website and anonymous admissions assistant.
// Private/institutional records must be excluded before projection.
async function loadOpenPublicClasses(adminInstance = admin) {
  const snapshot = await adminInstance.firestore().collection("classes").get();
  const today = new Date().toISOString().slice(0, 10);
  return snapshot.docs
    .filter(doc => !isPrivateClassRecord(doc.data()))
    .map(publicClass)
    .filter((course) => course.language !== "Swahili" || course.level === "A1")
    .filter((course) => isOpenPublicClass(course, today))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

function publicGermanTuition(level) {
  return Object.prototype.hasOwnProperty.call(TUITION, level) ? TUITION[level] : null;
}

async function publicClassesHandler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const [classes, config] = await Promise.all([loadOpenPublicClasses(), readCoursePricing(admin.firestore())]);
    const pricing = presentPricing(config);
    const projected = classes.map(course => {
      const program = course.language === "Swahili" ? "swahili" : "german";
      const price = selectRegistrationCoursePrice(pricing, program, course.level, course.title);
      return price
        ? { ...course, tuitionGhs: price.total, coursePrice: price, centralPricing: true,
            ...(price.className ? { availability: "always", isSelfLearning: true } : {}) }
        : course;
    });

    // Live Classes updates must appear immediately. Do not allow the browser,
    // Vercel edge cache, or another CDN to serve an older class catalogue.
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0, s-maxage=0");
    res.setHeader("CDN-Cache-Control", "no-store");
    res.setHeader("Vercel-CDN-Cache-Control", "no-store");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    return res.status(200).json({
      classes: projected.filter((course) => course.language !== "Swahili"),
      swahiliClasses: projected.filter((course) => course.language === "Swahili"),
      pricing,
      source: "firestore",
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("public classes error", error);
    return res.status(500).json({ error: "Could not load public classes" });
  }
}

module.exports = { publicClassesHandler, publicClass, publicStatus, dateOnly, isOpenPublicClass, loadOpenPublicClasses, publicGermanTuition };
