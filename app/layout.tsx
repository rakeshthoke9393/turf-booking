import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Book a turf slot", description: "See free cricket turfs in Nashik and book a slot" };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#15803d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><main className="wrap">{children}</main></body>
    </html>
  );
}
