import type { Metadata } from "next";
import "../globals.css";
import QuickNav from "@/components/quick-nav";

export const metadata: Metadata = {
  title: "ClubDZ",
  description: "Platform for Algerian university scientific clubs",
};

// Runs synchronously before first paint — prevents dark-mode flash (FOUC)
const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('clubdz-theme');
    if (t === 'dark') document.documentElement.classList.add('dark');
  } catch(e){}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <QuickNav />
      </body>
    </html>
  );
}
