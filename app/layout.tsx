import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "UstaTakip",
  description: "Oto servisler için araç geçmişi ve bakım hatırlatma uygulaması",
  applicationName: "UstaTakip",
  appleWebApp: {
    capable: true,
    title: "UstaTakip",
    statusBarStyle: "black-translucent",
  },
  // Eski iOS sürümleri için
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F172A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
