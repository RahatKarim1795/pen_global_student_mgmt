import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "pine" | "amber" | "rose" | "gold" | "ledger" | "ink";

const toneClasses: Record<Tone, string> = {
  pine: "tone-pine border-transparent",
  amber: "tone-amber border-transparent",
  rose: "tone-rose border-transparent",
  gold: "tone-gold border-transparent",
  ledger: "tone-ledger border-transparent",
  ink: "tone-ink border-border",
};

// Always a word: colour never carries meaning alone.
export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1 rounded-4xl border px-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 ease-out",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
