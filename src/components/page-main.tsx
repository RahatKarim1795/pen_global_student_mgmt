import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const mainEnter =
  "animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none";

export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8", mainEnter)}>
      {children}
    </main>
  );
}
