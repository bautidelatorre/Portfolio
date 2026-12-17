import type { Metadata, Viewport } from "next";

// Lets the admin be saved to the phone's home screen as its own app
// ("Bata CRM"), opening straight into the CRM without the browser bars.
export const metadata: Metadata = {
  title: "Bata CRM",
  manifest: "/admin-manifest.webmanifest",
  appleWebApp: { capable: true, title: "Bata CRM", statusBarStyle: "default" },
  icons: { apple: "/app-icons/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
