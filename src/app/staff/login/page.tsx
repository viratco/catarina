import { redirect } from "next/navigation";
import { isStaff } from "@/lib/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff sign in · Catarina" };

export default async function LoginPage() {
  if (await isStaff()) redirect("/staff");
  return (
    <main className="login-shell">
      <div className="login-card">
        <div style={{ textAlign: "center", display: "grid", gap: 6, justifyItems: "center" }}>
          <span className="brand-mark" style={{ background: "var(--forest)", width: 44, height: 44, borderRadius: 14, fontSize: "1.4rem" }}>
            C
          </span>
          <h1 style={{ fontSize: "1.7rem", marginTop: 6 }}>Catarina staff</h1>
          <p className="small muted">Enter the staff PIN</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
