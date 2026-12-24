import { redirect } from "next/navigation";
import { isStaff } from "@/lib/session";
import { staffText } from "@/lib/staff-i18n";
import { staffLang } from "@/lib/staff-lang";
import { LangSwitch } from "@/components/staff/lang-switch";
import { LoginForm } from "./login-form";
import { Wordmark } from "@/components/wordmark";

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
          <Wordmark className="wm-ink" />
          <h1 style={{ fontSize: "1.7rem", marginTop: 14 }}>{t.title}</h1>
          <p className="small muted">{t.prompt}</p>
        </div>
        <LoginForm wrongText={t.wrong} />
      </div>
    </main>
  );
}
