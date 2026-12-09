export const GHANA_TIMEZONE = "Africa/Accra";

const asDate = (value) => {
  if (!value) return null;
  if (typeof value?.toDate === "function") return value.toDate();
  if (typeof value?.seconds === "number") return new Date(value.seconds * 1000);
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const usesTwelveHourClock = (locale = "") =>
  String(locale || "").toLowerCase().startsWith("en");

export const formatZonedClock = (value, timeZone = GHANA_TIMEZONE, locale = "en-GB") => {
  const date = asDate(value);
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(locale || "en-GB", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: usesTwelveHourClock(locale),
    }).format(date);
  } catch {
    return "";
  }
};

export const getDeviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

export const getGhanaDeviceTimeNotice = (
  value = new Date(),
  locale = "en-GB",
  deviceTimeZone = getDeviceTimeZone(),
) => {
  if (!deviceTimeZone || deviceTimeZone === GHANA_TIMEZONE) return null;

  const ghanaTime = formatZonedClock(value, GHANA_TIMEZONE, locale);
  const deviceTime = formatZonedClock(value, deviceTimeZone, locale);
  if (!ghanaTime || !deviceTime || ghanaTime === deviceTime) return null;

  return {
    ghanaTime,
    deviceTime,
    deviceTimeZone,
    message: `Ghana time now: ${ghanaTime}. Your browser time-zone setting differs from Ghana. Class countdowns use Ghana time.`,
  };
};

// Keep class recurrence authoritative; display conversion never changes UTC session instants.
export const resolveClassTimeZone = (value) => {
  if (typeof value !== "string" || !value.trim()) return GHANA_TIMEZONE;
  try { new Intl.DateTimeFormat("en-GB", { timeZone: value }).format(); return value; }
  catch { return GHANA_TIMEZONE; }
};
export const classTimeZoneLabel = (zone) => resolveClassTimeZone(zone) === GHANA_TIMEZONE ? "Ghana time" : resolveClassTimeZone(zone);

export const CLASS_DISPLAY_ZONE_KEY = "falowen.classDisplayTimezone.v1";
export const isDisplayTimeZone = (value) => {
  if (value === "device" || value === "class") return true;
  if (typeof value !== "string" || !value.trim()) return false;
  try { new Intl.DateTimeFormat("en-GB", { timeZone: value }).format(); return true; }
  catch { return false; }
};
export const readClassDisplayZone = (storage) => {
  try {
    const value = (storage || globalThis.localStorage).getItem(CLASS_DISPLAY_ZONE_KEY);
    return isDisplayTimeZone(value) ? value : "device";
  } catch { return "device"; }
};
export const saveClassDisplayZone = (value, storage) => {
  if (!isDisplayTimeZone(value)) return false;
  try { (storage || globalThis.localStorage).setItem(CLASS_DISPLAY_ZONE_KEY, value); return true; }
  catch { return false; }
};
export const preferredDisplayTimeZone = (classZone, preference = readClassDisplayZone(), deviceZone = getDeviceTimeZone()) =>
  resolveClassTimeZone(preference === "class" ? classZone : preference === "device" ? deviceZone : preference);
