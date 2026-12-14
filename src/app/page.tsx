import Link from "next/link";
import { QrCode } from "lucide-react";

export default function Home() {
  return (
    <main className="center-page">
      <div className="card">
        <div className="wifi-icon">
          <QrCode />
        </div>
        <h1 style={{ fontSize: "1.9rem" }}>Welcome to Catarina</h1>
        <p className="muted">Scan the QR code in your room for Wi-Fi, room service and breakfast.</p>
        <Link href="/staff" className="small muted">
          Staff sign in
        </Link>
      </div>
    </main>
  );
}
