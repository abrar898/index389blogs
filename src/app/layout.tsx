import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CopyCodeListener } from "@/components/articles/CopyCodeButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const dynamic = "force-dynamic";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "Index 389 — Cybersecurity Research, Threat Intelligence & Knowledge Base",
    template: "%s | Index 389",
  },
  description:
    "An independent cybersecurity research publication, vulnerability laboratory, and technical knowledge base for offensive verification and defensive engineering.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  keywords: [
    "Cybersecurity",
    "Vulnerability Research",
    "CVE Analysis",
    "Hack The Box",
    "Penetration Testing",
    "Active Directory",
    "Linux Security",
  ],
  authors: [{ name: "Index 389 Research Team" }],
  openGraph: {
    title: "Index 389 — Cybersecurity Research & Technical Knowledge Base",
    description: "In-depth CVE analysis, lab walkthroughs, exploit research, and security engineering.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#0b121e] text-[#a4b1cd] antialiased selection:bg-[#9fef00]/25 selection:text-[#9fef00]">
        <CopyCodeListener />
        <Suspense fallback={<div className="h-16 border-b border-[#1f3352] bg-[#0b121e]" />}>
          <Header />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
