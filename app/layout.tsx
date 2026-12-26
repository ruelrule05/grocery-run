import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { LocalDataProvider } from "@/components/local-data-provider";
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
  title: {
    default: "Grocery Run",
    template: "%s · Grocery Run",
  },
  description:
    "Local-first grocery trips: aisle-sorted lists, pantry stock, and price history on your device.",
  applicationName: "Grocery Run",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <LocalDataProvider>{children}</LocalDataProvider>
      </body>
    </html>
  );
}
