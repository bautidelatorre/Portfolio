import type { Metadata } from "next";
import { DM_Mono, Geist, Geist_Mono, Zalando_Sans } from "next/font/google";
import { getSiteSettings } from "@/lib/actions/settings";
import { SITE_URL } from "@/lib/niches";
import { googleFontStylesheetUrl } from "@/lib/google-fonts";
import { ThemeStyle } from "@/components/site/ThemeStyle";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const zalandoSans = Zalando_Sans({
  variable: "--font-zalando-sans",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const DESCRIPTION = "Industrial designer in Córdoba, Argentina: 3D modeling, product rendering, CGI and furniture design.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bautista de la Torre — Industrial Designer",
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Bautista de la Torre",
    title: "Bautista de la Torre — Industrial Designer",
    description: DESCRIPTION,
    images: [{ url: "/api/og", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/api/og"] },
  icons: { apple: "/app-icons/icon-180.png" },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const fontUrl = googleFontStylesheetUrl(settings.fontFamily);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${zalandoSans.variable} ${dmMono.variable} h-full antialiased`}
    >
      <head>
        {fontUrl && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            <link rel="stylesheet" href={fontUrl} />
            <style>{`:root { --font-sans: '${settings.fontFamily}', var(--font-zalando-sans), sans-serif; --default-font-family: '${settings.fontFamily}', var(--font-zalando-sans), sans-serif; }`}</style>
          </>
        )}
        <ThemeStyle
          accentColor={settings.accentColor}
          backgroundColor={settings.backgroundColor}
          darkColor={settings.darkColor}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
