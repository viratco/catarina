import { AutoRefresh } from "@/components/auto-refresh";
import { StaffBoard } from "@/components/staff/board";
import { StaffNav } from "@/components/staff-nav";
import { rpc } from "@/lib/db";
import { vapidPublicKey } from "@/lib/push";
import { requireStaff } from "@/lib/session";
import type { StaffBoardData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catarina staff" };

export default async function StaffPage() {
  await requireStaff();
  const data = await rpc<StaffBoardData>("staff_board");
  return (
    <div className="s-shell">
      <AutoRefresh seconds={5} />
      <StaffNav active="/staff" />
      <StaffBoard data={data} renderedAt={new Date().toISOString()} vapidKey={vapidPublicKey()} />
    </div>
  );
}
