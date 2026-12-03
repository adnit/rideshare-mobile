import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Pwa from "@/components/Pwa";
import { Njoftimet } from "@/components/Njoftimet";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RideShare",
  description: "Udhëtime të përbashkëta për në AAB",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Pwa />
        {/* Java 11: zilja e njoftimeve personale, në çdo faqe për përdoruesin e kyçur. */}
        <div className="topbar"><Njoftimet /></div>
        {children}
      </body>
    </html>
  );
}
