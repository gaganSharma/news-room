import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import { AuthPromptProvider } from "@/components/AuthPromptContext";
import { SiteHeaderWrapper } from "@/components/SiteHeaderWrapper";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "The Civic Chronicle — Local Newsroom & Community Feed",
    template: "%s | The Civic Chronicle",
  },
  description:
    "Independent local journalism in a fast, social newspaper feed. Read freely, follow your preferred editors, and join the neighborhood conversation.",
};

function HeaderFallback() {
  return (
    <header className="border-b border-rule bg-paper">
      <div className="mx-auto max-w-6xl px-4 py-7 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-accent">
          Independent Local Journalism · Free To Read
        </p>
        <p className="broadsheet-headline mt-1 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          The Civic Chronicle
        </p>
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal?: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-accent/15 selection:text-ink">
        <AuthPromptProvider>
          <Suspense fallback={<HeaderFallback />}>
            <SiteHeaderWrapper />
          </Suspense>
          {children}
          {modal}
        </AuthPromptProvider>
      </body>
    </html>
  );
}
