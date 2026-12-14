"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { FormActions, FormField } from "@/components/form-field";
import { Spinner } from "@/components/spinner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AssessmentStatus } from "@/generated/prisma/enums";
import { ASSESSMENT_STATUS_LABELS } from "@/lib/labels";

type ModuleOption = { id: string; label: string };
type Errors = Partial<Record<"moduleId" | "title" | "deadline" | "status", string[]>>;

const statusItems = (Object.keys(ASSESSMENT_STATUS_LABELS) as AssessmentStatus[]).map((status) => ({
  value: status,
  label: ASSESSMENT_STATUS_LABELS[status],
}));

export function AssessmentForm({ modules, timezone }: { modules: ModuleOption[]; timezone: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [status, setStatus] = useState<AssessmentStatus>("OPEN");
  const moduleItems = modules.map((module) => ({ value: module.id, label: module.label }));

  function error(field: keyof Errors) {
    return errors[field]?.[0];
  }
  function invalid(field: keyof Errors) {
    return error(field) ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {};
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId,
          title: String(form.get("title") ?? ""),
          deadline: String(form.get("deadline") ?? ""),
          status,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        if (!json.fieldErrors) toast.error(json.error ?? "Could not create the assessment. Please try again.");
        return;
      }
      toast.success("Assessment created.");
      router.push(`/staff/assessments/${json.id}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="title" label="Title" error={error("title")} className="md:col-span-2">
          <Input id="title" name="title" required maxLength={120} autoComplete="off" {...invalid("title")} />
        </FormField>
        <FormField id="moduleId" label="Module" error={error("moduleId")}>
          <Select items={moduleItems} value={moduleId} onValueChange={setModuleId}>
            <SelectTrigger id="moduleId" className="w-full" {...invalid("moduleId")}>
              <SelectValue placeholder="Choose a module" />
            </SelectTrigger>
            <SelectContent>
              {moduleItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField
          id="deadline"
          label="Deadline"
          helper={`Entered in ${timezone}. Change the timezone in Settings.`}
          error={error("deadline")}
        >
          <Input
            id="deadline"
            name="deadline"
            type="datetime-local"
            required
            className="font-mono tabular-nums"
            {...invalid("deadline")}
          />
        </FormField>
        <FormField id="status" label="Status" error={error("status")}>
          <Select items={statusItems} value={status} onValueChange={(next) => next && setStatus(next as AssessmentStatus)}>
            <SelectTrigger id="status" className="w-full" {...invalid("status")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
      <FormActions>
        <Link href="/staff/assessments" className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          Create assessment
        </Button>
      </FormActions>
    </form>
  );
}
