import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";
import { CheckProvider } from "@/lib/check-store";
import { ServiceWorker } from "@/components/ServiceWorker";
import { Splash } from "@/components/Splash";
import { PrefsApplier } from "@/lib/prefs";
import { RequirementsProvider } from "@/components/Requirements";

// Runs before paint: skip the intro if it already played this session.
const SPLASH_GATE = `try{if(sessionStorage.getItem("bb-splash")||/^\\/(staff|poster)/.test(location.pathname))document.documentElement.classList.add("bb-seen");var z=localStorage.getItem("bb-text");if(z==="lg")document.documentElement.style.fontSize="112.5%";else if(z==="xl")document.documentElement.style.fontSize="125%"}catch(e){}`;


const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "BerkasBeres",
  description: "Check your documents before you go to the kelurahan, then book an arrival time.",
  applicationName: "BerkasBeres",
  appleWebApp: { capable: true, title: "BerkasBeres", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#f2541b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_GATE }} />
      </head>
      <body className="min-h-full">
        <LangProvider>
          <PrefsApplier />
          <Splash />
          <RequirementsProvider>
          <CheckProvider>
            <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col bg-paper sm:my-0 sm:shadow-[0_0_0_1px_var(--color-line)]">
              {children}
            </div>
          </CheckProvider>
          </RequirementsProvider>
        </LangProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
