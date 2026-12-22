import { SPOTS } from "./places";
import type { OrderStatus, RequestKind, RequestStatus } from "./types";

/**
 * Staff screens in English or Hindi. Each phone picks its own language with the
 * हिंदी / English switch (saved in the catarina_lang cookie). Guest pages stay English.
 */
export type Lang = "en" | "hi";
export const LANG_COOKIE = "catarina_lang";

export function asLang(value: string | undefined | null): Lang {
  return value === "hi" ? "hi" : "en";
}

const en = {
  nav: { board: "Board", setup: "Setup", qr: "QR codes", signOut: "Sign out", staff: "Staff", switchTo: "हिंदी" },
  login: { title: "Catarina staff", prompt: "Enter the staff PIN", wrong: "Wrong PIN, try again" },
  board: {
    today: "Today",
    updated: (time: string) => `Live · updated ${time}`,
    statNew: "New",
    statProgress: "In progress",
    statDone: "Done in 24 h",
    allRooms: "All rooms",
    roomPaused: "Requests paused",
    calmTitle: "All caught up",
    calmAll: "No open requests or breakfast orders.",
    calmRoom: (room: string) => `Nothing open for ${room}.`,
    calmMore: "New ones appear here automatically.",
    finished: (n: number) => `Finished in the last 24 hours (${n})`,
    colTime: "Time",
    colRoom: "Room",
    colWhat: "What",
    colStatus: "Status",
    nothingYet: "Nothing yet.",
    breakfastLine: (items: string) => `Breakfast: ${items}`,
    title: "(n) New · Catarina staff",
  },
  job: {
    room: "Room",
    breakfast: "Breakfast",
    callingStaff: "Guest is calling staff",
    bring: "Bring",
    total: "Total",
    justNow: "just now",
    minAgo: (m: number) => `${m} min ago`,
    hourAgo: (h: number, m: number) => `${h} h ${m} min ago`,
    waiting: "waiting",
    onMyWay: "On my way",
    markDone: "Mark done",
    startPreparing: "Start preparing",
    markDelivered: "Mark delivered",
    cancel: "Cancel",
    confirmCancel: (what: "order" | "request", room: string) =>
      `Cancel this ${what === "order" ? "breakfast order" : "request"} for ${room}?`,
  },
  sound: { on: "Sound on", off: "Turn on sound" },
  push: {
    title: "Get an alert for every request",
    text: "New requests and breakfast orders arrive on this phone even when the app is closed.",
    turnOn: "Turn on",
    turningOn: "Turning on…",
    on: "Notifications on",
    onHint: "Notifications are on for this phone",
    blockedTitle: "Notifications are blocked",
    blockedText: "Allow notifications for this app in the phone's settings, then reopen this page.",
    iosTitle: "Get alerts on this iPhone",
    iosText: "Tap Share, then Add to Home Screen. Open Catarina from the Home Screen and turn on notifications here.",
    stopConfirm: "Stop notifications on this phone?",
    noTest: "Turned on, but the test notification didn't arrive. Check the phone's notification settings.",
    failed: "Couldn't turn on notifications on this phone. Please try again.",
    testTitle: "Notifications are on",
    testBody: "This phone will now get every new request and breakfast order, even when the app is closed.",
  },
  requests: {
    call_staff: "Staff called to the room",
    towels: "Fresh towels",
    cleaning: "Room cleaning",
    water: "Drinking water",
    bedding: "Extra pillows or blanket",
    other: "Request",
  } satisfies Record<RequestKind, string>,
  requestStatus: { new: "Sent", in_progress: "On the way", done: "Done", cancelled: "Cancelled" } satisfies Record<RequestStatus, string>,
  orderStatus: { new: "Received", preparing: "Preparing", delivered: "Delivered", cancelled: "Cancelled" } satisfies Record<OrderStatus, string>,
};

export type StaffText = typeof en;

const hi: StaffText = {
  nav: { board: "बोर्ड", setup: "सेटअप", qr: "QR कोड", signOut: "साइन आउट", staff: "स्टाफ़", switchTo: "English" },
  login: { title: "Catarina स्टाफ़", prompt: "स्टाफ़ PIN डालें", wrong: "गलत PIN, फिर से डालें" },
  board: {
    today: "आज",
    updated: (time: string) => `लाइव · ${time} पर अपडेट`,
    statNew: "नए",
    statProgress: "चल रहे",
    statDone: "24 घंटे में पूरे",
    allRooms: "सभी कमरे",
    roomPaused: "अनुरोध बंद हैं",
    calmTitle: "सब काम पूरा",
    calmAll: "कोई नया अनुरोध या नाश्ते का ऑर्डर नहीं है।",
    calmRoom: (room: string) => `${room} के लिए कुछ बाकी नहीं।`,
    calmMore: "नए अनुरोध यहाँ अपने आप दिखेंगे।",
    finished: (n: number) => `पिछले 24 घंटे में पूरे हुए (${n})`,
    colTime: "समय",
    colRoom: "कमरा",
    colWhat: "क्या",
    colStatus: "स्थिति",
    nothingYet: "अभी कुछ नहीं।",
    breakfastLine: (items: string) => `नाश्ता: ${items}`,
    title: "(n) नए · Catarina स्टाफ़",
  },
  job: {
    room: "कमरा",
    breakfast: "नाश्ता",
    callingStaff: "मेहमान स्टाफ़ को बुला रहे हैं",
    bring: "कब लाना है",
    total: "कुल",
    justNow: "अभी",
    minAgo: (m: number) => `${m} मिनट पहले`,
    hourAgo: (h: number, m: number) => `${h} घंटे ${m} मिनट पहले`,
    waiting: "इंतज़ार में",
    onMyWay: "जा रहे हैं",
    markDone: "काम पूरा",
    startPreparing: "बनाना शुरू करें",
    markDelivered: "पहुँचा दिया",
    cancel: "रद्द करें",
    confirmCancel: (what: "order" | "request", room: string) =>
      `${room} का यह ${what === "order" ? "नाश्ते का ऑर्डर" : "अनुरोध"} रद्द करें?`,
  },
  sound: { on: "आवाज़ चालू है", off: "आवाज़ चालू करें" },
  push: {
    title: "हर अनुरोध की सूचना पाएँ",
    text: "ऐप बंद होने पर भी नए अनुरोध और नाश्ते के ऑर्डर इस फ़ोन पर आएँगे।",
    turnOn: "चालू करें",
    turningOn: "चालू हो रहा है…",
    on: "सूचनाएँ चालू",
    onHint: "इस फ़ोन पर सूचनाएँ चालू हैं",
    blockedTitle: "सूचनाएँ ब्लॉक हैं",
    blockedText: "फ़ोन की सेटिंग में इस ऐप के लिए सूचनाएँ चालू करें, फिर यह पेज दोबारा खोलें।",
    iosTitle: "इस iPhone पर सूचनाएँ पाएँ",
    iosText: "Share दबाएँ, फिर Add to Home Screen। होम स्क्रीन से Catarina खोलें और यहाँ सूचनाएँ चालू करें।",
    stopConfirm: "इस फ़ोन पर सूचनाएँ बंद करें?",
    noTest: "चालू हो गया, पर टेस्ट सूचना नहीं आई। फ़ोन की सूचना सेटिंग देखें।",
    failed: "इस फ़ोन पर सूचनाएँ चालू नहीं हो सकीं। फिर से कोशिश करें।",
    testTitle: "सूचनाएँ चालू हैं",
    testBody: "अब ऐप बंद होने पर भी हर नया अनुरोध और नाश्ते का ऑर्डर इस फ़ोन पर आएगा।",
  },
  requests: {
    call_staff: "स्टाफ़ को कमरे में बुलाया",
    towels: "ताज़े तौलिए",
    cleaning: "कमरे की सफ़ाई",
    water: "पीने का पानी",
    bedding: "अतिरिक्त तकिया या कंबल",
    other: "अन्य अनुरोध",
  },
  requestStatus: { new: "नया", in_progress: "जा रहे हैं", done: "पूरा", cancelled: "रद्द" },
  orderStatus: { new: "नया", preparing: "बन रहा है", delivered: "पहुँचा दिया", cancelled: "रद्द" },
};

export function staffText(lang: Lang): StaffText {
  return lang === "hi" ? hi : en;
}

/** "Room 3" (the default room name) becomes "कमरा 3" in Hindi, "Terrace" becomes "टैरेस"; custom names stay as typed. */
export function roomLabel(name: string, lang: Lang): string {
  if (lang !== "hi") return name;
  const match = name.match(/^Room (\d+)$/);
  if (match) return `कमरा ${match[1]}`;
  return SPOTS.find((spot) => spot.name === name)?.nameHi ?? name;
}

/** Delivery times are saved in English ("Tomorrow, 8:00 am"); show them in Hindi when asked. */
export function deliverLabel(value: string, lang: Lang): string {
  if (lang !== "hi") return value;
  if (value === "As soon as possible") return "जितनी जल्दी हो सके";
  return value.replace(/^Today, /, "आज, ").replace(/^Tomorrow, /, "कल, ");
}
