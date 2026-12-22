import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { GuestApp } from "@/components/guest/guest-app";
import { rpc } from "@/lib/db";
import { greeting } from "@/lib/format";
import { spotByNumber } from "@/lib/places";
import type { GuestRoomData } from "@/lib/types";

export const dynamic = "force-dynamic";
// Guest actions keep running after the reply to remind staff about unanswered requests (see actions.ts).
export const maxDuration = 300;

type Props = { params: Promise<{ room: string }> };

async function load(param: string): Promise<GuestRoomData> {
  const room = Number(param);
  if (!/^\d{1,3}$/.test(param) || !room) notFound();
  const spot = spotByNumber(room);
  if (spot) redirect(`/spot/${spot.slug}`);
  const data = await rpc<GuestRoomData | null>("guest_room", { p_room: room });
  if (!data) notFound();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { room } = await params;
  return { title: `Room ${room} · Catarina` };
}

export default async function RoomPage({ params }: Props) {
  const { room } = await params;
  const data = await load(room);
  return (
    <>
      <AutoRefresh seconds={15} />
      <GuestApp data={data} greeting={greeting()} />
    </>
  );
}
