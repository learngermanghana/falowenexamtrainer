// This link only requests the pilot UI. The server decides who can start calls.
export function wantsFalowenLive(search, flag = process.env.REACT_APP_FALOWEN_LIVE) {
  return flag !== "0" || new URLSearchParams(search || "").get("live-pilot") === "1";
}
