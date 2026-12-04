import { playSound } from "./feedbackAudio.js";

const LOCAL_EVENT_KEY = "falowen_local_notification_events_v1";
const MAX_LOCAL_EVENTS = 30;

const readLocalEvents = () => {
  try {
    if (typeof window === "undefined") return [];
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_EVENT_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const writeLocalEvents = (events = []) => {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LOCAL_EVENT_KEY, JSON.stringify(events.slice(0, MAX_LOCAL_EVENTS)));
  } catch (_error) {}
};

const inferEventType = (title = "", body = "") => {
  const text = `${title} ${body}`.toLowerCase();
  if (text.includes("feedback") || text.includes("score") || text.includes("result") || text.includes("marked")) return "Feedback";
  if (text.includes("assignment") || text.includes("submission") || text.includes("resubmission") || text.includes("draft")) return "Assignment";
  if (text.includes("class note") || text.includes("vocabulary")) return "Class Notes";
  if (text.includes("payment") || text.includes("contract") || text.includes("account") || text.includes("login")) return "Account";
  return "Update";
};

const inferEventRoute = (type = "") => {
  if (type === "Feedback") return "/campus/results";
  if (type === "Assignment") return "/campus/course?submitWork=1";
  if (type === "Account") return "/campus/account";
  return "/campus/course";
};

export const getLocalNotificationEvents = () => readLocalEvents();

export const createLocalNotificationEvent = ({ title, body = "", type = "", route = "", tag = "" } = {}) => {
  if (!title || typeof window === "undefined") return null;
  const timestamp = Date.now();
  const resolvedType = type || inferEventType(title, body);
  const event = {
    id: tag || `local-${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
    type: resolvedType,
    title,
    body,
    timestamp,
    source: "interaction",
    route: route || inferEventRoute(resolvedType),
    data: { route: route || inferEventRoute(resolvedType) },
  };
  const existing = readLocalEvents().filter((item) => item.id !== event.id);
  writeLocalEvents([event, ...existing]);
  try {
    window.dispatchEvent(new CustomEvent("falowen:push-notification", { detail: { notification: event } }));
  } catch (_error) {}
  return event;
};

export const playFeedbackSound = async (kind = "info") =>
  playSound(kind === "error" ? "retry" : kind);

// Exams Room only: lightweight success feedback, not a push notification.
// The mounted ToastProvider renders the toast and plays its existing success chime.
export const announceExamSuccess = (message) => {
  if (!message || typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent("falowen:exam-success", { detail: { message } }));
  return true;
};

export const sendBrowserNotification = async ({ title, body, tag } = {}) => {
  if (typeof window === "undefined" || typeof Notification === "undefined") return false;
  let permission = Notification.permission;
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch (error) {
      return false;
    }
  }
  if (permission !== "granted") return false;
  try {
    new Notification(title || "Falowen update", { body: body || "", tag: tag || "falowen-interaction" });
    return true;
  } catch (error) {
    return false;
  }
};

export const triggerInteractionFeedback = async ({
  sound = "info",
  toastMessage = "",
  toastVariant = "info",
  showToast,
  notificationTitle,
  notificationBody,
  notificationTag,
  notificationRoute,
  notificationType,
  vibratePattern,
} = {}) => {
  if (typeof showToast === "function" && toastMessage) showToast(toastMessage, toastVariant, { playSound: false });
  if (notificationTitle) {
    createLocalNotificationEvent({
      title: notificationTitle,
      body: notificationBody || "",
      type: notificationType || inferEventType(notificationTitle, notificationBody),
      route: notificationRoute,
      tag: notificationTag,
    });
  }
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && Array.isArray(vibratePattern)) {
    navigator.vibrate(vibratePattern);
  }
  await Promise.allSettled([
    playFeedbackSound(sound),
    notificationTitle ? sendBrowserNotification({ title: notificationTitle, body: notificationBody, tag: notificationTag }) : Promise.resolve(false),
  ]);
};
