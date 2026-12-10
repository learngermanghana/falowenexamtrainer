import { getBackendUrl } from "../services/backendUrl";

const REVIEW_MESSAGE = "Registration requires verification. It appears you may already have a Falowen account. Free trial access is limited to one trial per learner per language. Please sign in to your existing account or contact info@falowen.app for assistance.";
const UNAVAILABLE_MESSAGE = "Registration verification is temporarily unavailable. Please try again shortly or contact info@falowen.app.";
const referenceSuffix = result => /^[a-f0-9-]{36}$/i.test(result?.reference || "") ? ` Support reference: ${result.reference}.` : "";

const registrationError = (code, message, result, reason) => {
  const error = new Error(message + referenceSuffix(result));
  error.signupReason = reason;
  error.supportReference = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(result?.reference || "") ? result.reference : "";
  error.code = code;
  return error;
};

export function canDeferSignupVerification(error) {
  return error?.code === "auth/duplicate-check-unavailable" && /^(REQUEST_FAILED|INVALID_RESPONSE|MISSING_PERMIT|NETWORK_REVIEW_PENDING|HTTP_5\d\d)$/.test(error.signupReason || "");
}

export async function checkSignupDuplicate({ name, email, phone, emergencyContactPhone, program, browserId, studentCode }) {
  let response;
  try {
    // The signup endpoint is called directly in production so Cloud Run sees
    // the request network rather than the Vercel server's shared egress IP.
    const base = process.env.NODE_ENV === "production"
      ? "https://europe-west1-falowen-examiner-trainer.cloudfunctions.net/api"
      : getBackendUrl();
    response = await fetch(`${base}/auth/signup-duplicate-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, emergencyContactPhone, program, browserId, studentCode }),
      cache: "no-store",
    });
  } catch {
    throw registrationError("auth/duplicate-check-unavailable", "Could not reach the registration verification service. Check your connection and try again. If the problem continues, contact info@falowen.app.", null, "REQUEST_FAILED");
  }

  const result = await Promise.resolve().then(() => response.json()).catch(() => null);
  if (response.status === 202 && result?.code === "NETWORK_REVIEW_PENDING") {
    throw registrationError("auth/duplicate-check-unavailable", "Registration requires a manual review.", result, "NETWORK_REVIEW_PENDING");
  }
  if (response.status === 409) {
    throw registrationError("auth/duplicate-review-required", REVIEW_MESSAGE, result, "REVIEW_REQUIRED");
  }
  if (response.status !== 200) {
    const message = response.status === 422
      ? "Please check your full name, email, and provide two valid, different contact numbers."
      : response.status === 429
        ? "Too many registration attempts. Please wait 15 minutes before trying again or contact info@falowen.app."
        : UNAVAILABLE_MESSAGE;
    throw registrationError("auth/duplicate-check-unavailable", message, result, `HTTP_${response.status}`);
  }
  if (result?.code !== "CLEAR") {
    throw registrationError("auth/duplicate-check-unavailable", "The registration service returned an incomplete response. Please contact info@falowen.app if retrying does not help.", result, "INVALID_RESPONSE");
  }
  if (program) {
    if (!/^[a-f0-9]{48}$/.test(result.permit || "")) {
      throw registrationError("auth/duplicate-check-unavailable", UNAVAILABLE_MESSAGE, result, "MISSING_PERMIT");
    }
    return result.permit;
  }
  return true;
}
