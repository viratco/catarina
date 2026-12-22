import type { Metadata } from "next";
import { GuidelineCards } from "@/components/guideline-cards";
import { GUIDELINE_CARDS } from "@/lib/guidelines";

// Print view of the house guideline cards (house rules, nothing private).
// /guidelines prints all five; /guidelines?card=pool prints one.
export const metadata: Metadata = { title: "Guest guidelines · Catarina", robots: { index: false } };

export default async function GuidelinesPrintPage({ searchParams }: { searchParams: Promise<{ card?: string }> }) {
  const { card } = await searchParams;
  const cards = card ? GUIDELINE_CARDS.filter((item) => item.id === card) : GUIDELINE_CARDS;
  return (
    <main className="gl-print">
      <GuidelineCards cards={cards.length ? cards : GUIDELINE_CARDS} />
    </main>
  );
}
