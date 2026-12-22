/**
 * Offline Hindi for guest notes: no AI and no outside service.
 *
 * A fixed word and phrase list covers what guests usually write (room items, things not working,
 * food preferences, times, quantities). Filler words ("please", "can we", "the") are dropped, words
 * it doesn't know stay in English, and "चाहिए" is added when the guest is asking for something.
 * The result is short staff Hindi, e.g. "Can we get an iron and two extra hangers please"
 * → "इस्त्री और 2 अतिरिक्त हैंगर चाहिए". Staff always see the guest's original words too.
 *
 * To teach it a new word, add it to TERMS (lowercase English or Hinglish → Hindi).
 */

const TERMS: Record<string, string> = {
  // Pool table and terrace quick asks (src/lib/places.ts)
  "pool cues and balls": "पूल के क्यू और बॉल",
  "chalk for the cues": "क्यू के लिए चॉक",
  "set up the pool table": "पूल टेबल पर नया गेम लगाना है",
  "pool table": "पूल टेबल",
  "light the bonfire": "अलाव जलाना है",
  "clean up the terrace": "टैरेस की टेबल साफ़ करनी है",
  "room guest": "कमरे के मेहमान",
  cue: "क्यू",
  cues: "क्यू",
  ball: "बॉल",
  balls: "बॉल",
  chalk: "चॉक",
  terrace: "टैरेस",
  people: "लोग",
  // Problems and states (longer phrases win over single words)
  "not working": "काम नहीं कर रहा",
  "isn't working": "काम नहीं कर रहा",
  "isnt working": "काम नहीं कर रहा",
  "is not working": "काम नहीं कर रहा",
  "doesn't work": "काम नहीं कर रहा",
  "doesnt work": "काम नहीं कर रहा",
  "does not work": "काम नहीं कर रहा",
  "stopped working": "बंद हो गया",
  "not coming": "नहीं आ रहा",
  "not turning on": "चालू नहीं हो रहा",
  "won't turn on": "चालू नहीं हो रहा",
  "no hot water": "गर्म पानी नहीं आ रहा",
  "no water": "पानी नहीं आ रहा",
  "no electricity": "बिजली नहीं है",
  "no power": "बिजली नहीं है",
  "power cut": "बिजली गई",
  "not clean": "साफ़ नहीं है",
  "too cold": "बहुत ठंडा",
  "too hot": "बहुत गर्म",
  "too loud": "बहुत शोर",
  broken: "टूटा हुआ",
  leaking: "लीक हो रहा",
  leak: "लीक",
  dirty: "गंदा",
  "smells bad": "बदबू आ रही है",
  "smell bad": "बदबू आ रही है",
  "bad smell": "बदबू आ रही है",
  smell: "बदबू",
  smells: "बदबू",
  smelly: "बदबू",
  noise: "शोर",
  noisy: "शोर",
  blocked: "जाम",
  clogged: "जाम",
  stuck: "अटका हुआ",
  missing: "नहीं है",
  wet: "गीला",
  cold: "ठंडा",
  hot: "गर्म",
  warm: "गुनगुना",

  // Room items
  "bath towel": "नहाने का तौलिया",
  "hand towel": "हाथ का तौलिया",
  "face towel": "मुँह का तौलिया",
  towel: "तौलिया",
  pillow: "तकिया",
  "pillow cover": "तकिये का कवर",
  blanket: "कंबल",
  quilt: "रज़ाई",
  razai: "रज़ाई",
  duvet: "रज़ाई",
  comforter: "रज़ाई",
  bedsheet: "चादर",
  "bed sheet": "चादर",
  sheet: "चादर",
  bed: "बिस्तर",
  mattress: "गद्दा",
  "ironing board": "इस्त्री बोर्ड",
  iron: "इस्त्री",
  hanger: "हैंगर",
  "phone charger": "फ़ोन चार्जर",
  "mobile charger": "मोबाइल चार्जर",
  "laptop charger": "लैपटॉप चार्जर",
  charger: "चार्जर",
  cable: "केबल",
  adapter: "एडाप्टर",
  adaptor: "एडाप्टर",
  "extension board": "एक्सटेंशन बोर्ड",
  "extension cord": "एक्सटेंशन बोर्ड",
  extension: "एक्सटेंशन बोर्ड",
  socket: "सॉकेट",
  plug: "प्लग",
  "hair dryer": "हेयर ड्रायर",
  hairdryer: "हेयर ड्रायर",
  dryer: "हेयर ड्रायर",
  kettle: "केतली",
  soap: "साबुन",
  shampoo: "शैम्पू",
  conditioner: "कंडीशनर",
  toothbrush: "टूथब्रश",
  toothpaste: "टूथपेस्ट",
  comb: "कंघी",
  "toilet paper": "टॉयलेट पेपर",
  "toilet roll": "टॉयलेट पेपर",
  tissue: "टिश्यू",
  tissues: "टिश्यू",
  napkin: "नैपकिन",
  dustbin: "कूड़ेदान",
  bin: "कूड़ेदान",
  garbage: "कचरा",
  trash: "कचरा",
  rubbish: "कचरा",
  slipper: "चप्पल",
  slippers: "चप्पल",
  "mosquito repellent": "मच्छर भगाने की मशीन",
  "mosquito coil": "मच्छर की अगरबत्ती",
  mosquito: "मच्छर",
  mosquitoes: "मच्छर",
  "room heater": "रूम हीटर",
  heater: "हीटर",
  ac: "एसी",
  "air conditioner": "एसी",
  "air conditioning": "एसी",
  fan: "पंखा",
  light: "लाइट",
  lights: "लाइट",
  bulb: "बल्ब",
  lamp: "लैंप",
  tv: "टीवी",
  television: "टीवी",
  remote: "रिमोट",
  wifi: "वाई-फ़ाई",
  "wi-fi": "वाई-फ़ाई",
  internet: "इंटरनेट",
  password: "पासवर्ड",
  geyser: "गीज़र",
  "hot water": "गर्म पानी",
  shower: "शावर",
  tap: "नल",
  flush: "फ्लश",
  toilet: "टॉयलेट",
  bathroom: "बाथरूम",
  washroom: "बाथरूम",
  sink: "सिंक",
  door: "दरवाज़ा",
  lock: "ताला",
  key: "चाबी",
  keys: "चाबी",
  window: "खिड़की",
  curtain: "पर्दा",
  curtains: "पर्दे",
  chair: "कुर्सी",
  table: "मेज़",
  mirror: "शीशा",
  wardrobe: "अलमारी",
  cupboard: "अलमारी",
  cup: "कप",
  mug: "मग",
  glass: "गिलास",
  glasses: "गिलास",
  plate: "प्लेट",
  spoon: "चम्मच",
  fork: "काँटा",
  knife: "चाकू",
  bowl: "कटोरी",
  "water bottle": "पानी की बोतल",
  bottle: "बोतल",
  ice: "बर्फ़",
  laundry: "कपड़े धुलाई",
  clothes: "कपड़े",
  umbrella: "छाता",
  "first aid": "फ़र्स्ट एड",
  medicine: "दवा",
  doctor: "डॉक्टर",
  bonfire: "अलाव",
  firewood: "लकड़ी",
  wood: "लकड़ी",
  candle: "मोमबत्ती",
  matchbox: "माचिस",
  lighter: "लाइटर",
  dog: "कुत्ता",
  pet: "पालतू जानवर",
  luggage: "सामान",
  bags: "सामान",
  bag: "बैग",
  taxi: "टैक्सी",
  cab: "टैक्सी",
  car: "गाड़ी",
  parking: "पार्किंग",
  bill: "बिल",
  invoice: "बिल",
  room: "कमरा",
  housekeeping: "हाउसकीपिंग",
  cleaning: "सफ़ाई",
  clean: "साफ़",
  "wake up call": "जगाने के लिए कॉल",
  "wake-up call": "जगाने के लिए कॉल",
  "check out": "चेक-आउट",
  checkout: "चेक-आउट",
  "check in": "चेक-इन",
  "late checkout": "देर से चेक-आउट",

  // Food and drink
  tea: "चाय",
  chai: "चाय",
  coffee: "कॉफ़ी",
  "black coffee": "ब्लैक कॉफ़ी",
  milk: "दूध",
  sugar: "चीनी",
  "less sugar": "कम चीनी",
  "no sugar": "बिना चीनी",
  "sugar free": "बिना चीनी",
  sweetener: "शुगर-फ़्री",
  honey: "शहद",
  salt: "नमक",
  pepper: "काली मिर्च",
  spicy: "तीखा",
  "less spicy": "कम तीखा",
  "not spicy": "तीखा नहीं",
  "no spice": "बिना मिर्च",
  "less oil": "कम तेल",
  oil: "तेल",
  chilli: "मिर्च",
  chili: "मिर्च",
  "green chilli": "हरी मिर्च",
  onion: "प्याज़",
  onions: "प्याज़",
  garlic: "लहसुन",
  ginger: "अदरक",
  jain: "जैन",
  butter: "मक्खन",
  ghee: "घी",
  curd: "दही",
  yogurt: "दही",
  egg: "अंडा",
  eggs: "अंडे",
  bread: "ब्रेड",
  toast: "टोस्ट",
  jam: "जैम",
  juice: "जूस",
  fruit: "फल",
  fruits: "फल",
  water: "पानी",
  "drinking water": "पीने का पानी",
  "warm water": "गुनगुना पानी",
  soda: "सोडा",
  breakfast: "नाश्ता",
  lunch: "दोपहर का खाना",
  dinner: "रात का खाना",
  food: "खाना",
  veg: "शाकाहारी",
  vegetarian: "शाकाहारी",
  vegan: "वीगन (दूध-घी नहीं)",
  "gluten free": "ग्लूटेन-फ़्री",
  allergy: "एलर्जी",
  allergic: "एलर्जी",
  "nut allergy": "मेवे से एलर्जी",
  nuts: "मेवे",
  peanut: "मूँगफली",
  peanuts: "मूँगफली",
  baby: "बच्चा",
  kids: "बच्चे",
  child: "बच्चा",

  // Time
  now: "अभी",
  "right now": "अभी",
  asap: "जितनी जल्दी हो सके",
  "as soon as possible": "जितनी जल्दी हो सके",
  urgent: "ज़रूरी",
  urgently: "ज़रूरी",
  quickly: "जल्दी",
  quick: "जल्दी",
  fast: "जल्दी",
  soon: "जल्दी",
  later: "बाद में",
  "in the morning": "सुबह",
  morning: "सुबह",
  afternoon: "दोपहर",
  "in the evening": "शाम को",
  evening: "शाम",
  night: "रात",
  tonight: "आज रात",
  today: "आज",
  tomorrow: "कल",
  minutes: "मिनट",
  mins: "मिनट",
  min: "मिनट",
  hour: "घंटा",
  hours: "घंटे",

  // Please don't
  "do not disturb": "परेशान न करें",
  "dont disturb": "परेशान न करें",
  "don't disturb": "परेशान न करें",
  dnd: "परेशान न करें",
  "no cleaning": "सफ़ाई नहीं चाहिए",
  "don't clean": "सफ़ाई नहीं चाहिए",
  "dont clean": "सफ़ाई नहीं चाहिए",
  "do not clean": "सफ़ाई नहीं चाहिए",
  "no need": "ज़रूरत नहीं",
  "don't need": "ज़रूरत नहीं",
  "dont need": "ज़रूरत नहीं",
  "do not need": "ज़रूरत नहीं",
  "don't": "मत",
  dont: "मत",
  "do not": "मत",

  // Small words that carry meaning
  and: "और",
  or: "या",
  without: "बिना",
  no: "बिना",
  bad: "खराब",
  "not good": "ठीक नहीं",
  friend: "दोस्त",
  friends: "दोस्त",
  guest: "मेहमान",
  guests: "मेहमान",
  visitor: "मेहमान",
  visitors: "मेहमान",
  coming: "आ रहे हैं",
  arriving: "आ रहे हैं",
  leaving: "जा रहे हैं",
  "chal raha": "चल रहा",
  "chal rha": "चल रहा",
  kharab: "खराब",
  kid: "बच्चा",
  "no more": "और नहीं",
  not: "नहीं",
  less: "कम",
  more: "और",
  extra: "अतिरिक्त",
  another: "एक और",
  "one more": "एक और",
  "a few": "कुछ",
  some: "कुछ",
  very: "बहुत",
  too: "बहुत",
  big: "बड़ा",
  small: "छोटा",
  new: "नया",
  fresh: "ताज़ा",
  change: "बदल दें",
  replace: "बदल दें",
  refill: "फिर से भर दें",
  fix: "ठीक कर दें",
  repair: "ठीक कर दें",
  remove: "हटा दें",
  "take away": "ले जाएँ",
  pick: "ले जाएँ",
  help: "मदद",
  call: "कॉल",

  // Hinglish
  chahiye: "चाहिए",
  chahie: "चाहिए",
  pani: "पानी",
  paani: "पानी",
  garam: "गर्म",
  thanda: "ठंडा",
  kamra: "कमरा",
  saaf: "साफ़",
  safai: "सफ़ाई",
  jaldi: "जल्दी",
  nahi: "नहीं",
  nahin: "नहीं",
  kam: "कम",
  zyada: "ज़्यादा",
  jyada: "ज़्यादा",
  ek: "एक",
  aur: "और",
  bhejo: "भेज दें",
  bhej: "भेज दें",
  khana: "खाना",
  doodh: "दूध",
  cheeni: "चीनी",
  bistar: "बिस्तर",
  takiya: "तकिया",
  kambal: "कंबल",
  tauliya: "तौलिया",
  chadar: "चादर",
};

const NUMBERS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  couple: "2", pair: "1 जोड़ी",
};

// Asking for something: these add "चाहिए" at the end (and are not shown themselves).
const ASKING = new Set([
  "need", "needs", "needed", "want", "wanted", "get", "bring", "send", "give", "require", "required",
  "request", "requesting", "provide", "arrange", "like", "please", "pls", "plz", "can", "could", "may",
]);

// Filler words dropped from the Hindi.
const FILLER = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "am", "i", "we", "us", "me", "my", "our",
  "you", "your", "it", "its", "it's", "this", "that", "these", "those", "there", "here", "to", "for", "of",
  "in", "on", "at", "by", "from", "up", "into", "do", "does", "did", "have", "has", "had", "will", "would",
  "shall", "should", "kindly", "thanks", "thank", "thankyou", "hi", "hello", "hey", "sir", "maam", "ma'am",
  "bhaiya", "bhai", "ji", "i'd", "id", "we'd", "i'm", "im", "we're", "i'll", "we'll", "with", "him", "her", "them", "he", "she", "they", "also", "just", "so", "if", "possible", "some", "any", "all", "what", "how",
  "when", "where", "which", "let", "know", "ok", "okay", "yes", "dear", "team", "staff", "someone", "us",
  "send", "kar", "karo", "kardo", "karna", "dena", "do", "de", "hai", "hain", "ka", "ki", "ke", "mein", "me",
]);

const PHRASE_LENGTHS = [...new Set(Object.keys(TERMS).map((term) => term.split(" ").length))].sort((a, b) => b - a);

function lookup(words: string[]): string | undefined {
  const key = words.join(" ");
  if (TERMS[key]) return TERMS[key];
  // Plurals: towels → towel, glasses → glass
  if (words.length === 1) {
    const word = words[0];
    if (word.endsWith("es") && TERMS[word.slice(0, -2)]) return TERMS[word.slice(0, -2)];
    if (word.endsWith("s") && TERMS[word.slice(0, -1)]) return TERMS[word.slice(0, -1)];
  } else {
    const last = words[words.length - 1];
    if (last.endsWith("s") && TERMS[[...words.slice(0, -1), last.slice(0, -1)].join(" ")]) {
      return TERMS[[...words.slice(0, -1), last.slice(0, -1)].join(" ")];
    }
  }
  return undefined;
}

/** Simple staff Hindi for what a guest typed, or "" when none of it is recognised. */
export function guestNoteToHindi(text: string): string {
  const source = String(text ?? "").trim();
  if (!source) return "";
  // Already in Hindi script: nothing to do.
  if (/[ऀ-ॿ]/.test(source)) return "";

  // Each part of the message on its own ("TV not working, also need towels").
  const parts = source
    .replace(/(\d)\.(\d)/g, "$1:$2") // 8.30 → 8:30
    .split(/[,;!?\n.]+|\balso\b|\band then\b/i)
    .map((part) => translatePart(part))
    .filter((part) => part.text);
  const known = parts.reduce((sum, part) => sum + part.known, 0);
  const unknown = parts.reduce((sum, part) => sum + part.unknown, 0);
  if (!known || unknown > known * 2) return ""; // mostly unknown words: show the original only
  return parts.map((part) => part.text).join(", ");
}

function translatePart(source: string): { text: string; known: number; unknown: number } {
  const original = source
    .replace(/[’`]/g, "'")
    .replace(/(\d)\s*(am|pm)\b/gi, "$1 $2")
    .replace(/[^A-Za-z0-9:'\-\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const words = original.map((word) => word.toLowerCase());

  const out: string[] = [];
  let known = 0;
  let unknown = 0;
  let asking = false;
  let problem = false;
  let untilTime = false;

  for (let i = 0; i < words.length; ) {
    let matched = false;
    for (const length of PHRASE_LENGTHS) {
      if (i + length > words.length) continue;
      const hindi = lookup(words.slice(i, i + length));
      if (hindi === undefined) continue;
      if (hindi === "चाहिए") asking = true;
      else if (/नहीं चाहिए|ज़रूरत नहीं|न करें|^मत$/.test(hindi)) {
        out.push(hindi);
        problem = true; // a "please don't" note: never add चाहिए
      }
      else {
        out.push(hindi);
        if (/काम नहीं|नहीं आ रहा|नहीं हो रहा|टूटा|लीक|गंदा|बदबू|शोर|जाम|अटका|बंद हो|बिजली|नहीं है/.test(hindi)) {
          problem = true;
        }
      }
      known += 1;
      i += length;
      matched = true;
      break;
    }
    if (matched) continue;

    const word = words[i];
    const previous = words[i - 1] ?? "";
    const next = words[i + 1] ?? "";
    if ((word === "am" || word === "pm") && /^\d/.test(previous)) {
      out[out.length - 1] = `${out[out.length - 1]} ${word}`; // "8 am"
      if (untilTime) {
        out[out.length - 1] += " तक";
        untilTime = false;
      }
    } else if (word === "till" || word === "until") {
      untilTime = true; // "till 11 am" → "11 am तक"
    } else if (NUMBERS[word]) {
      out.push(NUMBERS[word]);
    } else if (/^\d/.test(word)) {
      const isTime = /^\d{1,2}(:\d{2})?$/.test(word) && ["at", "by", "around", "till", "until"].includes(previous);
      const unit = ["am", "pm", "min", "mins", "minutes", "hour", "hours"].includes(next);
      out.push(isTime && !unit ? `${word} बजे` : word); // "at 5" → "5 बजे"
      if (untilTime && !unit) {
        out[out.length - 1] += " तक";
        untilTime = false;
      }
    } else if (ASKING.has(word)) {
      asking = true;
    } else if (!FILLER.has(word)) {
      out.push(original[i]); // unknown word: keep the guest's own word, as typed
      unknown += 1;
    }
    i += 1;
  }

  if (!known) return { text: "", known: 0, unknown };
  if (asking && !problem) out.push("चाहिए");

  // Tidy: drop repeats next to each other and a dangling "और" at the ends.
  const tidy = out.filter((word, index) => word !== out[index - 1]);
  while (tidy[0] === "और") tidy.shift();
  while (tidy.length && tidy[tidy.length - 1] === "और") tidy.pop();
  return { text: tidy.join(" ").replace(/\s+/g, " ").trim(), known, unknown };
}
