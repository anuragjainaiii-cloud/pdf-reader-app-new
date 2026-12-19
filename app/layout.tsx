import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "./globals.css";
export const metadata:Metadata={title:"PDF Voice — Listening Studio",description:"Turn your PDFs into a personal listening experience."};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" className="dark"><body>{children}</body></html>}
