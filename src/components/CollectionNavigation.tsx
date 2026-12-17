"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";

type Guard = (leave: () => void) => void;
const NavigationContext = createContext<RefObject<Guard | null> | null>(null);

export function CollectionNavigation({ children }: { children: ReactNode }) {
  const guard = useRef<Guard | null>(null);
  return <NavigationContext.Provider value={guard}>{children}</NavigationContext.Provider>;
}

export function useDraftGuard(dirty: boolean, confirm: Guard) {
  const guardRef = useContext(NavigationContext);

  useEffect(() => {
    if (!dirty) return;
    if (guardRef) guardRef.current = confirm;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      if (guardRef?.current === confirm) guardRef.current = null;
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [confirm, dirty, guardRef]);
}

export function CollectionLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
}) {
  const guardRef = useContext(NavigationContext);
  const router = useRouter();

  return (
    <Link {...props} href={href} onNavigate={(event) => {
      if (!guardRef?.current) return;
      event.preventDefault();
      guardRef.current(() => router.push(href));
    }} />
  );
}
