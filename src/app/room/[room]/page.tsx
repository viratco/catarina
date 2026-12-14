import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { GuestApp } from "@/components/guest/guest-app";
import { rpc } from "@/lib/db";
import { greeting } from "@/lib/format";
import type { GuestRoomData } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ room: string }> };

async function load(param: string): Promise<GuestRoomData> {
  const room = Number(param);
  if (!/^\d{1,3}$/.test(param) || !room) notFound();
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
