import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpotApp } from "@/components/guest/spot-app";
import { rpc } from "@/lib/db";
import { greeting } from "@/lib/format";
import { isSpot, spotBySlug } from "@/lib/places";
import type { GuestRoomData, StaffSetupData } from "@/lib/types";

export const dynamic = "force-dynamic";
// Guest actions keep running after the reply to remind staff about unanswered requests (see actions.ts).
export const maxDuration = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const spot = spotBySlug((await params).slug);
  return { title: `${spot?.name ?? "Catarina"} · Catarina` };
}

export default async function SpotPage({ params }: Props) {
  const spot = spotBySlug((await params).slug);
  if (!spot) notFound();
  const [data, setup] = await Promise.all([
    rpc<GuestRoomData | null>("guest_room", { p_room: spot.number }),
    rpc<StaffSetupData>("staff_setup"),
  ]);
  if (!data) notFound();
  // Only room numbers and names reach the guest, for "Which room are you in?".
  const rooms = setup.rooms.filter((room) => !isSpot(room.number)).map((room) => ({ number: room.number, name: room.name }));
  return <SpotApp spot={spot} data={data} rooms={rooms} greeting={greeting()} />;
}
