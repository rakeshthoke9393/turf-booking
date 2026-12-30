import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "BookMyTurf", template: "%s · BookMyTurf" }, applicationName: "BookMyTurf", description: "See free turf slots in Nashik and book one" };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#15803d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><main className="wrap">{children}</main></body>
    </html>
  );
}
