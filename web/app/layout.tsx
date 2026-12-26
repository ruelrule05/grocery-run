import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { LocalDataProvider } from "@/components/local-data-provider";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <LocalDataProvider>{children}</LocalDataProvider>
      </body>
    </html>
  );
}
