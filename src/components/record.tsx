import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// IDs, money, references, deadlines and scores.
export const recordValue = "font-mono tabular-nums whitespace-nowrap";

export const listSwap = "animate-in fade-in duration-150 motion-reduce:animate-none";

type Row = { label: string; value: ReactNode; className?: string };

// Phone layout for a table row: below md, rows become stacked cards instead of squeezed columns.
export function RecordCard({
  href,
  title,
  badge,
  meta,
  rows,
}: {
  href?: string;
  title: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  rows: Row[];
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="font-medium">{title}</span>
        {badge}
      </div>
      {meta && <div className="text-xs text-muted-foreground">{meta}</div>}
      <dl className="mt-3 space-y-1.5 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className={cn("text-right", row.className)}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );

  const card = "block rounded-xl bg-card p-4 ring-1 ring-foreground/10";
  return (
    <li>
      {href ? (
        <Link href={href} className={cn(card, "transition-colors duration-150 hover:bg-muted")}>
          {body}
        </Link>
      ) : (
        <div className={card}>{body}</div>
      )}
    </li>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 py-10 text-center text-sm text-muted-foreground">
      <p>{children}</p>
      {action}
    </div>
  );
}
