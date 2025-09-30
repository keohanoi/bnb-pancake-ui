import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/layout/header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PancakeSwap UI - Decentralized Exchange on U2U Network",
  description: "Swap tokens on U2U Network with the best prices and minimal fees",
  keywords: ["PancakeSwap", "DEX", "U2U", "DeFi", "Token Swap", "U2U Network"],
  authors: [{ name: "PancakeSwap UI" }],
  creator: "PancakeSwap UI",
  publisher: "PancakeSwap UI",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://pancakeswap-ui.vercel.app",
    siteName: "PancakeSwap UI",
    title: "PancakeSwap UI - Decentralized Exchange on U2U Network",
    description: "Swap tokens on U2U Network with the best prices and minimal fees",
  },
  twitter: {
    card: "summary_large_image",
    title: "PancakeSwap UI - Decentralized Exchange on U2U Network",
    description: "Swap tokens on U2U Network with the best prices and minimal fees",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900`}
      >
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}