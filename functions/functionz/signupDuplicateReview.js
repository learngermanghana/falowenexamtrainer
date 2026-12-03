"use strict";
const { randomUUID } = require("node:crypto");
const { reviewSignupNetwork, observedSignupIp } = require("./signupNetworkReview");

// Public registration review: compare private student records on the server.
// Never return matched names, emails, phone numbers, codes, or record counts.
const REVIEW_MESSAGE = "We need to verify these registration details before creating a new account. If you already study with Falowen, log in or recover your password. Otherwise, contact admissions at info@falowen.app. If your family shares a number, admissions can review it.";
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 30;
const attemptsByIp = new Map();

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function canonicalPhone(value) {
  const raw = String(value || "").trim();
  if (!raw || !/^[+\d\s().-]+$/.test(raw)) return "";
  let number = digits(raw);
  if (number.startsWith("00") && number.length > 10) number = number.slice(2);
  // Ghanaian local/mobile and international representations should match.
  if (number.length === 10 && number.startsWith("0")) number = "233" + number.slice(1);
  else if (number.length === 9 && /^[235]/.test(number)) number = "233" + number;
  if (number.length < 7 || number.length > 15) return "";
  return number;
}

function canonicalEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  const match = email.match(/^([^\s@]+)@([^\s@]+\.[^\s@]+)$/);
  if (!match) return "";
  const [, originalLocal, originalDomain] = match;
  if (!["gmail.com", "googlemail.com"].includes(originalDomain)) return email;
  // Gmail dots and plus labels are not distinct inboxes. Other domains differ.
  return originalLocal.split("+")[0].replace(/\./g, "") + "@gmail.com";
}

function canonicalName(value) {
  const words = String(value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  // The order of given and family names often varies between registrations.
  return words.length >= 2 ? words.sort().join(" ") : "";
}

function legacyPhoneVariants(value) {
  const id = canonicalPhone(value);
  if (!id) return [];
  const variants = [String(value || "").trim(), id, "+" + id];
  if (id.startsWith("233") && id.length === 12) {
    const local = "0" + id.slice(3);
    const national = id.slice(3);
    variants.push(
      local,
      national,
      // Older enrolment sheets often store grouped Ghana mobile numbers.
      local.slice(0, 3) + " " + local.slice(3, 6) + " " + local.slice(6),
      "+233 " + national.slice(0, 2) + " " + national.slice(2, 5) + " " + national.slice(5)
    );
  }
  return [...new Set(variants.filter(Boolean))].slice(0, 10);
}

function validatedApplication(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = String(raw.name || "").trim().slice(0, 180);
  const email = String(raw.email || "").trim().slice(0, 254);
  const phone = String(raw.phone || "").trim().slice(0, 50);
  const emergency = String(raw.emergencyContactPhone || "").trim().slice(0, 50);
  if (name.split(/\s+/).length < 2 || !canonicalEmail(email) || !canonicalPhone(phone)
      || !canonicalPhone(emergency) || canonicalPhone(phone) === canonicalPhone(emergency)) return null;
  return { name, email, phone, emergency };
}

function matchesExisting(application, student) {
  const existing = student || {};
  const email = canonicalEmail(application.email);
  const primary = canonicalPhone(application.phone);
  const studentEmail = canonicalEmail(existing.email || existing.authEmail || existing.emailIdentity);
  const studentPhone = canonicalPhone(existing.phone || existing.phoneNumber || existing.mobile || existing.phoneIdentity);
  return Boolean((email && studentEmail === email) || (primary && studentPhone === primary));
}

async function findProbableDuplicate(db, rawApplication) {
  const application = validatedApplication(rawApplication);
  if (!application) throw new Error("invalid_signup_identity");
  const students = db.collection("students");
  const phone = canonicalPhone(application.phone);
  const email = canonicalEmail(application.email);
  const variants = legacyPhoneVariants(application.phone);
  // Strong email and primary-phone matches can be checked with short indexed
  // lookups. Prefer these before touching shared emergency contact numbers.
  const directQueries = [
    students.where("phoneIdentity", "==", phone).limit(8),
    students.where("phone", "in", variants).limit(8),
    students.where("emailIdentity", "==", email).limit(8),
    students.where("email", "==", String(application.email).toLowerCase()).limit(8),
  ];
  const encountered = new Set();
  const checkSnapshot = (snapshot) => {
    for (const record of snapshot.docs || []) {
      if (encountered.has(record.id)) continue;
      encountered.add(record.id);
      if (matchesExisting(application, record.data())) return true;
    }
    return false;
  };
  for (const snapshot of await Promise.all(directQueries.map(query => query.get()))) {
    if (checkSnapshot(snapshot)) return true;
  }

  return false;
}

function allowedRequest(req) {
  const ip = observedSignupIp(req) || "unknown";
  const now = Date.now();
  if (attemptsByIp.size > 4096) attemptsByIp.clear();
  const previous = attemptsByIp.get(ip);
  const state = !previous || now - previous.startedAt > WINDOW_MS
    ? { startedAt: now, count: 0 } : previous;
  state.count += 1;
  attemptsByIp.set(ip, state);
  return state.count <= MAX_REQUESTS;
}

function registerSignupDuplicateReviewRoutes(app, { admin }) {
  app.post("/auth/signup-duplicate-check", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const reference = randomUUID();
    let stage = "rate_limit";
    const fail = async (status, code, message, reason = code) => {
      const diagnostic = { reference, stage, status, code, reason };
      console.warn("signup_diagnostic", JSON.stringify(diagnostic));
      // Do not allow unlimited writes from rate-limited traffic. Logging is
      // still available for these requests. Store no applicant contact data.
      if (status !== 429) {
        try {
          await admin.firestore().collection("signupDiagnostics").doc(reference).set({
            ...diagnostic,
            program: ["german", "swahili"].includes(req.body?.program) ? req.body.program : "unspecified",
            createdAt: new Date(),
          });
        } catch {
          console.warn("signup_diagnostic_store_failed", reference);
        }
      }
      return res.status(status).json({ code, message, reference });
    };
    if (!allowedRequest(req)) {
      return fail(429, "RATE_LIMITED", "Too many checks. Try again later or contact admissions.");
    }
    stage = "validation";
    if (!validatedApplication(req.body)) {
      return fail(422, "INVALID_DETAILS", "Check your name, email and two different valid contact numbers.");
    }
    try {
      stage = "contact_lookup";
      const db = admin.firestore();
      const duplicate = await findProbableDuplicate(db, req.body);
      if (duplicate) return fail(409, "REVIEW_REQUIRED", REVIEW_MESSAGE, "CONTACT_MATCH");
      // Older clients and institution signup retain contact-only checks until
      // the staged trial-permit enforcement is enabled.
      if (!["german", "swahili"].includes(req.body.program)) {
        return res.status(200).json({ code: "CLEAR" });
      }
      stage = "network_review_and_permit";
      const network = await reviewSignupNetwork({
        db, application: validatedApplication(req.body), program: req.body.program,
        browserId: req.body.browserId, studentCode: req.body.studentCode,
        emailIdentity: canonicalEmail(req.body.email), phoneIdentity: canonicalPhone(req.body.phone),
        ip: observedSignupIp(req),
      });
      if (network.hold) return fail(409, "REVIEW_REQUIRED", REVIEW_MESSAGE, "NETWORK_REVIEW_HOLD");
      return res.status(200).json({ code: "CLEAR", permit: network.permit });
    } catch (error) {
      // Do not log applicant PII, database record details, or match reasons.
      const rawCode = error?.code;
      const reason = typeof rawCode === "number" || (typeof rawCode === "string" && /^(?:[a-z][a-z0-9_-]{0,60}|\d{1,3})$/i.test(rawCode)) ? String(rawCode) : "lookup_failed";
      return fail(503, "CHECK_UNAVAILABLE", "Registration verification is temporarily unavailable. Please try again shortly or contact admissions.", reason);
    }
  });
}

module.exports = {
  canonicalPhone, canonicalEmail, canonicalName, legacyPhoneVariants,
  validatedApplication, matchesExisting, findProbableDuplicate,
  registerSignupDuplicateReviewRoutes,
};
