export const isFalowenIOS = () => typeof navigator !== "undefined" && /FalowenIOS\//.test(navigator.userAgent || "");
export const isPaymentsEnabled = () => !isFalowenIOS() && process.env.REACT_APP_ENABLE_PAYMENTS !== "false";
