import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import RiverScene from "@/components/RiverScene";
import WelcomeNotice from "@/components/WelcomeNotice";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Laluna Hoi An Riverside Hotel & Spa | Guest Services",
  description: "Exclusive guest services from Laluna Hoi An Riverside Hotel & Spa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <div className="flex min-h-screen flex-col bg-brand-50">
          <Header />
          <main className="flex flex-1 flex-col">{children}</main>
          <RiverScene />
        </div>
        <WelcomeNotice />
      </body>
    </html>
  );
}
