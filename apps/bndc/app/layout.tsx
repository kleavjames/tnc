import type { Metadata } from "next";
import { Anton, Montserrat, Yellowtail } from "next/font/google";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const yellowtail = Yellowtail({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-yellowtail",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://bndc.tnc.org.ph"),
  title: "BNDC 2027 — Made New",
  description:
    "Beyond the Numbers Discipleship Conference 2027. A one-day gathering for disciples and disciple-makers on what it means to be shaped by the Potter.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${montserrat.variable} ${yellowtail.variable} h-full antialiased`}
    >
      <body className={`${montserrat.className} min-h-full flex flex-col`}>
        {children}
      </body>
    </html>
  );
}
