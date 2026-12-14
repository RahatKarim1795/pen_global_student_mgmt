import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function FormField({
  id,
  label,
  optional,
  helper,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  helper?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {helper && !error && <p className="text-xs text-muted-foreground">{helper}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

// Sticky to the bottom on phones (clears the safe area); inline from md up.
export function FormActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-4 mt-2 flex flex-col-reverse gap-2 border-t bg-card px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] animate-in fade-in slide-in-from-bottom-2 duration-180 ease-out motion-reduce:animate-none *:w-full md:static md:mx-0 md:flex-row md:justify-end md:border-0 md:bg-transparent md:p-0 md:animate-none md:*:w-auto">
      {children}
    </div>
  );
}
