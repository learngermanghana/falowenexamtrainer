// Offline calling-code lookup used only for signup formatting and basic validation.
// Dialling codes include NANP area codes for small territories (e.g. +1 268).
// No external SMS, geolocation, phone API, or subscription.
const entries = `
AD:376 AE:971 AF:93 AG:1268 AI:1264 AL:355 AM:374 AO:244 AQ:672 AR:54 AS:1684 AT:43 AU:61 AW:297 AX:358 AZ:994 BA:387 BB:1246 BD:880 BE:32 BF:226 BG:359 BH:973 BI:257 BJ:229 BL:590 BM:1441 BN:673 BO:591 BQ:599 BR:55 BS:1242 BT:975 BV:47 BW:267 BY:375 BZ:501 CA:1 CC:61 CD:243 CF:236 CG:242 CH:41 CI:225 CK:682 CL:56 CM:237 CN:86 CO:57 CR:506 CU:53 CV:238 CW:599 CX:61 CY:357 CZ:420 DE:49 DJ:253 DK:45 DM:1767 DO:1809 DZ:213 EC:593 EE:372 EG:20 EH:212 ER:291 ES:34 ET:251 FI:358 FJ:679 FK:500 FM:691 FO:298 FR:33 GA:241 GB:44 GD:1473 GE:995 GF:594 GG:44 GH:233 GI:350 GL:299 GM:220 GN:224 GP:590 GQ:240 GR:30 GS:500 GT:502 GU:1671 GW:245 GY:592 HK:852 HM:672 HN:504 HR:385 HT:509 HU:36 ID:62 IE:353 IL:972 IM:44 IN:91 IO:246 IQ:964 IR:98 IS:354 IT:39 JE:44 JM:1876 JO:962 JP:81 KE:254 KG:996 KH:855 KI:686 KM:269 KN:1869 KP:850 KR:82 KW:965 KY:1345 KZ:7 LA:856 LB:961 LC:1758 LI:423 LK:94 LR:231 LS:266 LT:370 LU:352 LV:371 LY:218 MA:212 MC:377 MD:373 ME:382 MF:590 MG:261 MH:692 MK:389 ML:223 MM:95 MN:976 MO:853 MP:1670 MQ:596 MR:222 MS:1664 MT:356 MU:230 MV:960 MW:265 MX:52 MY:60 MZ:258 NA:264 NC:687 NE:227 NF:672 NG:234 NI:505 NL:31 NO:47 NP:977 NR:674 NU:683 NZ:64 OM:968 PA:507 PE:51 PF:689 PG:675 PH:63 PK:92 PL:48 PM:508 PN:64 PR:1787 PS:970 PT:351 PW:680 PY:595 QA:974 RE:262 RO:40 RS:381 RU:7 RW:250 SA:966 SB:677 SC:248 SD:249 SE:46 SG:65 SH:290 SI:386 SJ:47 SK:421 SL:232 SM:378 SN:221 SO:252 SR:597 SS:211 ST:239 SV:503 SX:1721 SY:963 SZ:268 TC:1649 TD:235 TF:262 TG:228 TH:66 TJ:992 TK:690 TL:670 TM:993 TN:216 TO:676 TR:90 TT:1868 TV:688 TW:886 TZ:255 UA:380 UG:256 UM:1 US:1 UY:598 UZ:998 VA:39 VC:1784 VE:58 VG:1284 VI:1340 VN:84 VU:678 WF:681 WS:685 YE:967 YT:262 ZA:27 ZM:260 ZW:263
`.trim().split(/\s+/);
const dialCodes = Object.fromEntries(entries.map(item => item.split(":")));
export const getCountryDialCode = (country) => dialCodes[String(country || "").toUpperCase()] || "";

const VALID_NATIONAL_LENGTHS = {
  GH: [9, 9], NG: [10, 10], KE: [9, 9], TZ: [9, 9],
  US: [10, 10], CA: [10, 10], GB: [10, 10],
  DE: [5, 13], FR: [9, 9], IN: [10, 10],
  ZA: [9, 9], UG: [9, 9], RW: [9, 9],
};

// Italy, the Vatican and San Marino can have significant initial zeros.
const SIGNIFICANT_ZERO = new Set(["IT", "VA", "SM"]);
export const phoneToE164 = (value, country = "") => {
  const raw = String(value || "").trim();
  if (!raw || !/^\+?[\d\s().-]+$/.test(raw)) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const explicitInternational = raw.startsWith("+") || raw.startsWith("00");
  if (explicitInternational) {
    const whole = raw.startsWith("00") ? digits.slice(2) : digits;
    if (whole.length < 7 || whole.length > 15 || whole.startsWith("0")) return "";
    // Apply known numbering-plan lengths even for explicit international input.
    const matching = Object.entries(VALID_NATIONAL_LENGTHS).filter(([iso]) => whole.startsWith(getCountryDialCode(iso)));
    if (matching.length && !matching.some(([iso, range]) => { const n = whole.slice(getCountryDialCode(iso).length); return n.length >= range[0] && n.length <= range[1] && (SIGNIFICANT_ZERO.has(iso) || !n.startsWith("0")); })) return "";
    return "+" + whole;
  }
  const calling = getCountryDialCode(country);
  if (!calling) return "";

  // NANP territories have a shared country calling code (+1) and a three-digit
  // area code. The displayed "+1268", for example, is NOT a four-digit country
  // calling code. Accept seven-digit local, ten-digit national and eleven-digit
  // unprefixed international representations without duplicating either code.
  if (calling.length === 4 && calling.startsWith("1")) {
    const areaCode = calling.slice(1);
    if (digits.length === 7) return "+1" + areaCode + digits;
    if (digits.length === 10) return "+1" + digits;
    if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
    return "";
  }

  const range = VALID_NATIONAL_LENGTHS[country] || [6, 12];
  const isValidNational = number =>
    number.length >= range[0] && number.length <= range[1] &&
    (calling + number).length <= 15;

  // A national number may itself begin with the country's calling code.
  // Give a valid national number priority: 9123456789 is a valid ten-digit
  // Indian national number, not "+91" followed by an eight-digit number.
  const national = SIGNIFICANT_ZERO.has(country)
    ? digits : digits.replace(/^0+/, "");
  if (isValidNational(national)) return "+" + calling + national;

  // A bare international number (without '+') is accepted only when its
  // remaining national portion is valid and the input cannot be national.
  if (digits.startsWith(calling)) {
    const internationalNational = digits.slice(calling.length);
    if (isValidNational(internationalNational)) return "+" + calling + internationalNational;
  }
  return "";
};

const examples = {
  GH: "024 123 4567", NG: "0803 123 4567", DE: "0151 23456789",
  GB: "07123 456789", KE: "0712 345 678", TZ: "0712 345 678",
  US: "(202) 555-0123", CA: "(416) 555-0123",
  FR: "06 12 34 56 78", IN: "09876 543210",
};
export const getNationalPhonePlaceholder = (country) =>
  examples[country] || "Local phone number or + international code";

export const formatNationalPhone = (raw, country) => {
  const value = String(raw || "").trim();
  if (!value || value.startsWith("+") || value.startsWith("00")) return value;
  const digits = value.replace(/\D/g, "");
  if (country === "GH" && digits.length === 10) return digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
  if (["KE", "TZ", "UG"].includes(country) && digits.length === 10) return digits.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
  if (country === "NG" && digits.length === 11) return digits.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
  if (["US", "CA"].includes(country) && digits.length === 10) return digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
  return value;
};
