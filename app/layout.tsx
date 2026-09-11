import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Forty — One rep closer",
  description:
    "40 little wins. A simple, at-your-pace rep timer: 20 reps of 10 seconds, then 20 reps of 5 seconds. Built for moving, not counting.",
  applicationName: "Forty",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Forty",
  },
  icons: { icon: "/forty.svg", apple: "/forty.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f3ed",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${barlowCondensed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
