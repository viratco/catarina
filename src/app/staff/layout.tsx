import type { Metadata } from "next";

// The staff pages install as their own app ("Catarina staff") with notifications.
export const metadata: Metadata = {
  manifest: "/staff.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Catarina staff", statusBarStyle: "black-translucent" },
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
