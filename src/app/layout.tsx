import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import IntroPlayer from "@/components/landing/IntroPlayer";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KPK 2026 - Komisi Pemilihan Kahim HME UNEJ",
    template: "%s | KPK 2026",
  },
  description:
    "Website Pemilihan Ketua Himpunan Mahasiswa Teknik Elektro Universitas Jember 2026.",
  icons: {
    icon: "/images/hme.png",
    apple: "/images/hme.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        {children}
        <Footer />
        <IntroPlayer />
      </body>
    </html>
  );
}
