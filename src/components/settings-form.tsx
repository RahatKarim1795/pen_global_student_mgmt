"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { FormActions, FormField } from "@/components/form-field";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Currency } from "@/generated/prisma/enums";

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "GBP", label: "GBP · Pound sterling" },
  { value: "USD", label: "USD · US dollar" },
  { value: "EUR", label: "EUR · Euro" },
  { value: "BDT", label: "BDT · Bangladeshi taka" },
];

export function SettingsForm({
  currency,
  timezone,
  timezones,
}: {
  currency: Currency;
  timezone: string;
  timezones: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [nextCurrency, setNextCurrency] = useState<Currency>(currency);
  const [nextTimezone, setNextTimezone] = useState(timezone);
  const [errors, setErrors] = useState<Partial<Record<"currency" | "timezone", string>>>({});
  const currencyItems = CURRENCIES.map((item) => ({ value: item.value, label: item.label }));
  const timezoneItems = timezones.map((zone) => ({ value: zone, label: zone }));
  const unchanged = nextCurrency === currency && nextTimezone === timezone;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: nextCurrency, timezone: nextTimezone }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({
          currency: json.fieldErrors?.currency?.[0],
          timezone: json.fieldErrors?.timezone?.[0],
        });
        if (!json.fieldErrors) toast.error(json.error ?? "Could not save settings. Please try again.");
        return;
      }
      setErrors({});
      toast.success("Settings saved.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField
          id="currency"
          label="Currency"
          helper="Amounts are relabelled. They are not converted."
          error={errors.currency}
        >
          <Select
            items={currencyItems}
            value={nextCurrency}
            onValueChange={(next) => next && setNextCurrency(next as Currency)}
          >
            <SelectTrigger id="currency" className="w-full" aria-invalid={errors.currency ? true : undefined}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencyItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField
          id="timezone"
          label="Timezone"
          helper="Deadlines and submission times use this timezone."
          error={errors.timezone}
        >
          <Select items={timezoneItems} value={nextTimezone} onValueChange={(next) => next && setNextTimezone(next)}>
            <SelectTrigger id="timezone" className="w-full" aria-invalid={errors.timezone ? true : undefined}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {timezoneItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
      <FormActions>
        <Button type="submit" disabled={pending || unchanged} aria-busy={pending}>
          {pending && <Spinner />}
          Save settings
        </Button>
      </FormActions>
    </form>
  );
}
