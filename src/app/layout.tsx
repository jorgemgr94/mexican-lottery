import type { ReactNode } from "react";
import { Navigation } from "@/components/Navigation";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import "@/styles/tokens.css";
import "@/styles/global.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-US">
      <body>
        <LanguageProvider>
          <Navigation />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
