"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "__all__";

export function UrlFilterSelect({
  param,
  value,
  options,
  allLabel,
  label,
}: {
  param: string;
  value?: string;
  options: { value: string; label: string }[];
  allLabel: string;
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const items = [{ value: ALL, label: allLabel }, ...options];

  function onChange(next: string | null) {
    const params = new URLSearchParams(window.location.search);
    if (!next || next === ALL) params.delete(param);
    else params.set(param, next);
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <div className="flex w-full flex-col gap-1.5 sm:w-auto">
      <Label htmlFor={id}>{label}</Label>
      <Select items={items} value={value ?? ALL} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full sm:min-w-44" aria-busy={pending}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
