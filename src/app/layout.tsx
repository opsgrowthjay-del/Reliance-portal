import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { TapFeedback } from "./TapFeedback";
import "./globals.css";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  variable: "--font-inter",
  weight: "400 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Reliance Client Portal",
  description: "Reliance Client Portal for solar installer lead review.",
  icons: {
    icon: "/lead-reliance-mark.png",
  },
  appleWebApp: {
    capable: true,
    title: "Reliance Client Portal",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c101a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <TapFeedback />
        {children}
      </body>
    </html>
  );
}
