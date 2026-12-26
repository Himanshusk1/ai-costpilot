import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { WorkloadProvider } from "@/components/workload-context";
import { SiteChrome } from "@/components/site-chrome";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "AI CostPilot — AI API Cost Optimization Platform",
    template: "%s | AI CostPilot",
  },
  description:
    "AI CostPilot helps teams discover AI usage, understand API spending, and optimize LLM costs across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and open-weight hosts.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "AI CostPilot — AI API Cost Optimization Platform",
    description:
      "Know every AI service your business uses. Understand what it costs. Discover where to save.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI CostPilot — AI API Cost Optimization Platform",
    description:
      "Know every AI service your business uses. Understand what it costs. Discover where to save.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased flex flex-col`}
      >
        <ThemeProvider>
          <WorkloadProvider>
            <SiteChrome>{children}</SiteChrome>
          </WorkloadProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
