import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Book a turf slot", description: "See free slots and book your cricket turf in Nashik" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><main className="wrap">{children}</main></body>
    </html>
  );
}
