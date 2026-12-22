// Printed guideline cards (/guidelines, also Staff → QR codes → Guideline cards). Edit the words here.
// Rooms and kitchen follow the Sandane Homes cards already in use; pool table, rooftop
// and bar were written for Catarina.

import {
  Baby,
  Ban,
  BellRing,
  Brush,
  CarTaxiFront,
  CigaretteOff,
  CircleDot,
  Flame,
  GlassWater,
  Handshake,
  Heart,
  HeartHandshake,
  Hourglass,
  KeyRound,
  Moon,
  Recycle,
  RotateCcw,
  ShieldCheck,
  Sofa,
  Sparkles,
  TriangleAlert,
  Users,
  UtensilsCrossed,
  VolumeX,
  Wine,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type Guideline = { icon: LucideIcon; title: string; text: string };

export type GuidelineCard = {
  id: string;
  /** Small gold line above the title. */
  kicker: string;
  title: string;
  intro: string;
  items: Guideline[];
  outro: string;
};

export const GUIDELINE_CARDS: GuidelineCard[] = [
  {
    id: "rooms",
    kicker: "Guest guidelines",
    title: "Welcome to Catarina!",
    intro: "We're delighted to have you with us.",
    items: [
      { icon: Hourglass, title: "Check-out by 11:00 am", text: "This gives us time to prepare the room for the next guest. Late check-out may incur extra charges." },
      { icon: KeyRound, title: "Personal belongings", text: "Please keep your valuables secure. Management is not responsible for personal belongings." },
      { icon: Sofa, title: "Respect the space", text: "Please take care of the furniture, linens and facilities." },
      { icon: Zap, title: "Energy matters", text: "Switch off lights, AC and appliances when not in use." },
      { icon: Moon, title: "Quiet hours", text: "Low noise is appreciated after 10:00 pm." },
      { icon: CigaretteOff, title: "No smoking indoors", text: "Smoking is allowed only in the marked outdoor areas." },
      { icon: Wine, title: "Enjoy responsibly", text: "Drinks are welcome in your room, at the bar and on the rooftop. Please keep the common areas calm and respectful." },
      { icon: Users, title: "Visitors", text: "Only registered guests can stay overnight. Day visitors are not allowed." },
      { icon: BellRing, title: "We're here to help", text: "Scan the QR code in your room to call staff, ask for towels or order breakfast." },
      { icon: Heart, title: "Kindness first", text: "Our team is here to make your stay special. A little courtesy keeps Catarina peaceful and welcoming." },
    ],
    outro: "Thank you for staying with us!",
  },
  {
    id: "kitchen",
    kicker: "Kitchen guidelines",
    title: "Welcome to the Catarina kitchen!",
    intro: "Let's keep it cosy and clean for everyone. A few simple guidelines:",
    items: [
      { icon: Brush, title: "Clean as you go", text: "Please wipe surfaces and tidy up while cooking." },
      { icon: UtensilsCrossed, title: "Dishes & utensils", text: "Let us know when you're done, so our team can wash them for the next guest." },
      { icon: Handshake, title: "Shared respect", text: "Only take what you need, and return items to their place." },
      { icon: Recycle, title: "Waste & recycling", text: "Dispose of trash properly and help us sort recyclables." },
      { icon: VolumeX, title: "Be considerate", text: "Keep noise and smells reasonable, so all guests can enjoy the space." },
    ],
    outro: "Thank you for helping!",
  },
  {
    id: "pool",
    kicker: "Pool table rules",
    title: "Rack 'em up!",
    intro: "Enjoy the game, and help us keep the table in great shape for everyone.",
    items: [
      { icon: GlassWater, title: "No drinks on the table", text: "Keep drinks, food and phones off the table and its rails. One spill can ruin the cloth." },
      { icon: Ban, title: "Don't sit on the table", text: "Please don't sit or lean on it, and skip jump shots that can tear the cloth." },
      { icon: CircleDot, title: "Chalk with care", text: "Chalk your cue away from the table, and keep the chalk off the cloth." },
      { icon: RotateCcw, title: "Put things back", text: "Return the cues to the rack and the balls to the tray when you finish." },
      { icon: Users, title: "Share the table", text: "If others are waiting, take turns and keep games friendly." },
      { icon: Baby, title: "Children", text: "Children are welcome to play with an adult around." },
      { icon: Wrench, title: "Tell us about damage", text: "If a cue, ball or the cloth is damaged, let us know so we can fix it." },
      { icon: BellRing, title: "Need cues or a new game?", text: "Scan the QR code at the table and we'll bring what you need." },
    ],
    outro: "Good game!",
  },
  {
    id: "rooftop",
    kicker: "Rooftop guidelines",
    title: "Up on the rooftop!",
    intro: "The best seat at Catarina. A few things to keep it safe and lovely for everyone.",
    items: [
      { icon: TriangleAlert, title: "Stay safe at the edge", text: "Please don't sit, stand or climb on the railings or walls." },
      { icon: Baby, title: "Children with an adult", text: "Children must be with an adult on the rooftop at all times." },
      { icon: Flame, title: "Bonfire", text: "Our team lights and puts out the bonfire. Please don't add anything to it or leave it unattended." },
      { icon: Wine, title: "Drinks welcome", text: "Bring your own, with no corkage. Please take care with glass." },
      { icon: CigaretteOff, title: "Smoking", text: "Smoke only in the marked area, and use the ashtrays." },
      { icon: Moon, title: "Quiet after 10:00 pm", text: "Keep music and voices low after 10:00 pm, for other guests and our neighbours." },
      { icon: Sparkles, title: "Leave it tidy", text: "Let us know when you're done, so the team can clear up." },
      { icon: BellRing, title: "Need ice, glasses or the bonfire?", text: "Scan the QR code on the rooftop and we'll be right up." },
    ],
    outro: "Enjoy the view!",
  },
  {
    id: "bar",
    kicker: "Bar guidelines",
    title: "Welcome to the bar!",
    intro: "Pour, relax and enjoy. Here's how we keep the bar a happy place.",
    items: [
      { icon: Wine, title: "Bring your own", text: "BYOB is welcome, with no corkage charge." },
      { icon: ShieldCheck, title: "Legal age only", text: "Alcohol is only for guests of legal drinking age." },
      { icon: GlassWater, title: "Glassware", text: "Please handle the glasses with care, and tell us about any breakage." },
      { icon: HeartHandshake, title: "Keep it friendly", text: "Be kind to other guests and our team, and keep things calm in shared spaces." },
      { icon: Moon, title: "Quiet after 10:00 pm", text: "Low music and voices after 10:00 pm, please." },
      { icon: CarTaxiFront, title: "Don't drink and drive", text: "Plan a cab or a driver if you've been drinking." },
      { icon: Sparkles, title: "Leave it tidy", text: "Let us know when you're done, so the team can clear the glasses." },
    ],
    outro: "Cheers, and enjoy responsibly!",
  },
];
