import type { ReactNode } from "react";
import { Navigation } from "@/components/Navigation";
import { StorageBoundary } from "@/components/StorageBoundary";
import "@/styles/tokens.css";
import "@/styles/global.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-US">
      <body>
        <StorageBoundary>
          <Navigation />
          {children}
        </StorageBoundary>
      </body>
    </html>
  );
}
