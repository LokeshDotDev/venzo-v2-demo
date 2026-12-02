import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VENZO — Dress Sharp. Stay Unforgettable.",
  description:
    "VENZO (@venzo_officiall) — Surat Atelier heavyweight streetwear & tailored essentials. Drop 04: eight pieces, three hundred of each, on one long rail.",
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#a895ff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
