// Shared spaces with their own QR code. Each one is stored as a row in `rooms` with
// a number above 100 (see supabase/seed.sql), so requests, alerts, reminders and the
// staff board work exactly as they do for rooms. Rooms keep numbers 1 to 99.

export type SpotAsk = {
  id: string;
  /** Button text for the guest. */
  label: string;
  hint: string;
  /** What staff see on the board and in the alert. Plain words the Hindi list knows. */
  message: string;
};

export type Spot = {
  slug: string;
  number: number;
  name: string;
  nameHi: string;
  /** "the pool table", used in sentences. */
  the: string;
  asks: SpotAsk[];
  /** Short notes shown on the guest page. Only things that are true for Catarina. */
  notes: string[];
  /** The list printed on the QR card. `icon` is an ask id, "bell" or "wifi". */
  card: { icon: string; text: string }[];
};

export const SPOTS: Spot[] = [
  {
    slug: "pool-table",
    number: 101,
    name: "Pool table",
    nameHi: "पूल टेबल",
    the: "the pool table",
    asks: [
      { id: "cues", label: "Cues & balls", hint: "A set for the table", message: "Pool cues and balls" },
      { id: "chalk", label: "Chalk", hint: "For the cue tips", message: "Chalk for the cues" },
      { id: "rack", label: "Set up the table", hint: "Rack the balls for a new game", message: "Set up the pool table" },
      { id: "ice", label: "Ice & glasses", hint: "Brought to the table", message: "Ice and glasses" },
    ],
    notes: ["Bring your own drinks, no corkage."],
    card: [
      { icon: "bell", text: "Call staff to the table" },
      { icon: "cues", text: "Cues, balls & chalk" },
      { icon: "rack", text: "Set up a new game" },
      { icon: "ice", text: "Ice & glasses" },
      { icon: "wifi", text: "Wi-Fi name & password" },
    ],
  },
  {
    slug: "terrace",
    number: 102,
    name: "Terrace",
    nameHi: "टैरेस",
    the: "the terrace",
    asks: [
      { id: "bonfire", label: "Light the bonfire", hint: "We'll set it up for you", message: "Light the bonfire" },
      { id: "ice", label: "Ice & glasses", hint: "Brought to the terrace", message: "Ice and glasses" },
      { id: "chairs", label: "Extra chairs", hint: "For more guests", message: "Extra chairs" },
      { id: "clean", label: "Clear the table", hint: "Take away plates and glasses", message: "Clean up the terrace" },
    ],
    notes: ["Bring your own drinks, no corkage."],
    card: [
      { icon: "bell", text: "Call staff to the terrace" },
      { icon: "bonfire", text: "Light the bonfire" },
      { icon: "ice", text: "Ice & glasses" },
      { icon: "chairs", text: "Extra chairs" },
      { icon: "wifi", text: "Wi-Fi name & password" },
    ],
  },
];

export const spotByNumber = (number: number) => SPOTS.find((spot) => spot.number === number);
export const spotBySlug = (slug: string) => SPOTS.find((spot) => spot.slug === slug);
export const isSpot = (number: number) => number > 100;

/** "Pool table", "Room 3". */
export function placeName(number: number): string {
  return spotByNumber(number)?.name ?? `Room ${number}`;
}

/** "पूल टेबल", "कमरा 3". */
export function placeNameHi(number: number): string {
  return spotByNumber(number)?.nameHi ?? `कमरा ${number}`;
}

/** Where a guest page for this room or spot lives. */
export function placePath(number: number): string {
  const spot = spotByNumber(number);
  return spot ? `/spot/${spot.slug}` : `/room/${number}`;
}
