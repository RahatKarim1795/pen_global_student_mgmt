"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";

type ProgrammeOption = {
  id: string;
  code: string;
  name: string;
  durationYears: number;
  annualFeeLabel: string;
};

export type StudentFormValues = {
  fullName: string;
  email: string;
  dateOfBirth: string;
  programmeId: string;
  yearOfStudy: number;
  status: EnrolmentStatus;
};

type Errors = Partial<Record<keyof StudentFormValues, string[]>>;

const statusItems = (Object.keys(ENROLMENT_STATUS_LABELS) as EnrolmentStatus[]).map((status) => ({
  value: status,
  label: ENROLMENT_STATUS_LABELS[status],
}));

export function StudentForm({
  programmes,
  initial,
  studentId,
  feeDueDays,
}: {
  programmes: ProgrammeOption[];
  initial?: StudentFormValues;
  studentId?: string;
  feeDueDays: number;
}) {
  const router = useRouter();
  const editing = Boolean(studentId);
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [programmeId, setProgrammeId] = useState<string | null>(initial?.programmeId ?? null);
  const [yearOfStudy, setYearOfStudy] = useState<string | null>(
    initial ? String(initial.yearOfStudy) : null,
  );
  const [status, setStatus] = useState<EnrolmentStatus>(initial?.status ?? "ENROLLED");

  const programme = programmes.find((option) => option.id === programmeId);
  const programmeItems = programmes.map((option) => ({
    value: option.id,
    label: `${option.code} · ${option.name}`,
  }));
  const yearItems = Array.from({ length: programme?.durationYears ?? 0 }, (_, index) => ({
    value: String(index + 1),
    label: `Year ${index + 1}`,
  }));

  function onProgrammeChange(next: string | null) {
    setProgrammeId(next);
    const duration = programmes.find((option) => option.id === next)?.durationYears ?? 0;
    if (Number(yearOfStudy) > duration) setYearOfStudy(null);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      fullName: form.get("fullName"),
      email: form.get("email"),
      dateOfBirth: form.get("dateOfBirth"),
      programmeId: programmeId ?? "",
      yearOfStudy: Number(yearOfStudy ?? 0),
      status,
    };

    startTransition(async () => {
      const res = await fetch(editing ? `/api/students/${studentId}` : "/api/students", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        if (!json.fieldErrors) toast.error(json.error ?? "Could not save the student. Please try again.");
        return;
      }
      setErrors({});
      toast.success(
        editing
          ? json.feeCreated
            ? "Student updated. A fee for the new year has been charged."
            : "Student updated."
          : json.feeCreated
            ? `Student ${json.studentNumber} created and first fee charged.`
            : `Student ${json.studentNumber} created.`,
      );
      router.push(`/staff/students/${json.id}`);
      router.refresh();
    });
  }

  const error = (field: keyof StudentFormValues) => errors[field]?.[0];
  const invalid = (field: keyof StudentFormValues) =>
    error(field) ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="fullName" label="Full name" error={error("fullName")}>
          <Input
            id="fullName"
            name="fullName"
            required
            autoComplete="off"
            defaultValue={initial?.fullName}
            {...invalid("fullName")}
          />
        </FormField>
        <FormField id="email" label="Email" error={error("email")}>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={initial?.email}
            {...invalid("email")}
          />
        </FormField>
        <FormField id="dateOfBirth" label="Date of birth" error={error("dateOfBirth")}>
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            required
            defaultValue={initial?.dateOfBirth}
            className="font-mono tabular-nums"
            {...invalid("dateOfBirth")}
          />
        </FormField>
        <FormField id="status" label="Enrolment status" error={error("status")}>
          <Select
            items={statusItems}
            value={status}
            onValueChange={(next) => next && setStatus(next as EnrolmentStatus)}
          >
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
        <FormField
          id="programmeId"
          label="Programme"
          error={error("programmeId")}
          helper={
            programme && !editing && status === "ENROLLED"
              ? `A Year ${yearOfStudy ?? "1"} fee of ${programme.annualFeeLabel} is charged on enrolment, due in ${feeDueDays} days.`
              : programme && status === "ENROLLED"
                ? `Moving to a new year charges that year's fee of ${programme.annualFeeLabel}.`
                : undefined
          }
        >
          <Select items={programmeItems} value={programmeId} onValueChange={onProgrammeChange}>
            <SelectTrigger id="programmeId" className="w-full" {...invalid("programmeId")}>
              <SelectValue placeholder="Choose a programme" />
            </SelectTrigger>
            <SelectContent>
              {programmeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField
          id="yearOfStudy"
          label="Year of study"
          error={error("yearOfStudy")}
          helper={programme ? `${programme.code} runs for ${programme.durationYears} ${programme.durationYears === 1 ? "year" : "years"}.` : "Choose a programme first."}
        >
          <Select
            items={yearItems}
            value={yearOfStudy}
            onValueChange={setYearOfStudy}
            disabled={!programme}
          >
            <SelectTrigger id="yearOfStudy" className="w-full" {...invalid("yearOfStudy")}>
              <SelectValue placeholder="Choose a year" />
            </SelectTrigger>
            <SelectContent>
              {yearItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormActions>
        <Link
          href={editing ? `/staff/students/${studentId}` : "/staff/students"}
          className={buttonVariants({ variant: "outline" })}
        >
          Cancel
        </Link>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {editing ? "Save changes" : "Create student"}
        </Button>
      </FormActions>
    </form>
  );
}
