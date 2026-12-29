import type { Metadata, Viewport } from "next";
import { Noto_Sans_Kannada, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PreferencesProvider } from "@/components/shared/PreferencesProvider";
import { MockModeBanner } from "@/components/shared/MockModeBanner";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const kannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kannada-google",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FirstShift — Your first day shouldn't be your first practice",
  description:
    "A voice-first, multilingual AI workplace communication simulator helping India's first-time job seekers practise real-world English conversations with Kannada and English coaching. Powered by Sarvam AI.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAFAFC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${kannada.variable}`}>
      <body className="font-sans antialiased min-h-dvh bg-surface text-on-surface flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <PreferencesProvider>
          <MockModeBanner />
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
