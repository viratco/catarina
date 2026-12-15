import { redirect } from "next/navigation";
import { isStaff } from "@/lib/session";
import { staffText } from "@/lib/staff-i18n";
import { staffLang } from "@/lib/staff-lang";
import { LangSwitch } from "@/components/staff/lang-switch";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff sign in · Catarina" };

export default async function LoginPage() {
  if (await isStaff()) redirect("/staff");
  const lang = await staffLang();
  const t = staffText(lang).login;
  return (
    <main className="login-shell">
      <div className="login-card">
        <LangSwitch lang={lang} className="on-light" />
        <div style={{ textAlign: "center", display: "grid", gap: 6, justifyItems: "center" }}>
          <span className="brand-mark" style={{ background: "var(--forest)", width: 44, height: 44, borderRadius: 14, fontSize: "1.4rem" }}>
            C
          </span>
          <h1 style={{ fontSize: "1.7rem", marginTop: 6 }}>{t.title}</h1>
          <p className="small muted">{t.prompt}</p>
        </div>
        <LoginForm wrongText={t.wrong} />
      </div>
    </main>
  );
}
