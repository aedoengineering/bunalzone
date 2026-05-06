import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bunal Zone — Premier Pickleball Court Booking",
  description:
    "Book your pickleball court at Bunal Zone. Real-time availability, instant GCash payment, and the best courts in town. Day rate ₱200/hr, Night rate ₱300/hr.",
  icons: { icon: "/logo.png" },
  openGraph: {
    title: "Bunal Zone — Premier Pickleball Court Booking",
    description:
      "Reserve a court in seconds. Real-time availability, GCash checkout, no fuss.",
    images: ["/logo.png"],
    type: "website",
  },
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
      <body className="min-h-full flex flex-col grain">
        <Navbar />
        <main className="flex-1 relative z-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
