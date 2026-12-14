import { QrCode } from "lucide-react";

export default function NotFound() {
  return (
    <main className="center-page">
      <div className="card">
        <div className="wifi-icon">
          <QrCode />
        </div>
        <h1 style={{ fontSize: "1.8rem" }}>We couldn&apos;t find that room</h1>
        <p className="muted">Please scan the QR code in your room again, or ask the caretaker for help.</p>
      </div>
    </main>
  );
}
