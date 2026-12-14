"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { recordValue } from "@/components/record";
import { ClassificationBadge, ResultStatusBadge } from "@/components/result-badges";
import { Spinner } from "@/components/spinner";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ResultStatus } from "@/generated/prisma/enums";

export type MarksheetRowData = {
  studentId: string;
  fullName: string;
  studentNumber: string;
  hasSubmission: boolean;
  isOverdue: boolean;
  score: number | null;
  status: ResultStatus | null;
  withheldReason: string | null;
};

export function Marksheet({ assessmentId, rows }: { assessmentId: string; rows: MarksheetRowData[] }) {
  return (
    <div className="overflow-x-auto max-md:[mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)]">
      <table className="w-full min-w-[44rem] caption-bottom text-sm">
        <thead>
          <tr className="border-b">
            <th className="sticky left-0 z-10 bg-card px-2 py-2 text-left font-medium max-md:shadow-[4px_0_8px_-6px_rgba(0,0,0,0.25)]">
              Student
            </th>
            <th className="px-2 py-2 text-left font-medium">Mark</th>
            <th className="px-2 py-2 text-left font-medium">Result</th>
            <th className="px-2 py-2 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <MarksheetRow
              key={`${row.studentId}-${row.score ?? "none"}-${row.status ?? "none"}`}
              assessmentId={assessmentId}
              row={row}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MarksheetRow({ assessmentId, row }: { assessmentId: string; row: MarksheetRowData }) {
  const router = useRouter();
  const [draft, setDraft] = useState(row.score === null ? "" : String(row.score));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<"save" | "publish" | "withhold" | null>(null);
  const [pending, startTransition] = useTransition();
  const score = wholeScore(draft);
  const dirty = score !== row.score;
  const saved = row.score !== null && !dirty;
  const inputError = error ?? (draft !== "" && score === null ? "Enter a whole number from 0 to 100." : undefined);

  function run(kind: "save" | "publish" | "withhold", body: unknown, success: string) {
    setError(undefined);
    setBusy(kind);
    startTransition(async () => {
      const res = await fetch(`/api/assessments/${assessmentId}/grades`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      setBusy(null);
      if (!res.ok) {
        setError(json.fieldErrors?.score?.[0] ?? json.fieldErrors?.withheldReason?.[0]);
        if (!json.fieldErrors) toast.error(json.error ?? "Could not save the mark. Please try again.");
        return;
      }
      toast.success(json.republish ? "Mark saved. Publish it again for the student to see the new mark." : success);
      router.refresh();
    });
  }

  return (
    <tr className="border-b last:border-0">
      <th
        scope="row"
        className="sticky left-0 z-10 bg-card px-2 py-3 text-left align-top font-medium max-md:shadow-[4px_0_8px_-6px_rgba(0,0,0,0.25)]"
      >
        <div>{row.fullName}</div>
        <div className="text-xs font-normal text-muted-foreground">
          <span className={recordValue}>{row.studentNumber}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {!row.hasSubmission && <span className="text-xs text-destructive">No submission</span>}
          {row.isOverdue && <StatusBadge tone="rose">Overdue</StatusBadge>}
        </div>
      </th>
      <td className="px-2 py-3 align-top">
        <form
          className="flex flex-wrap items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (score === null) return;
            run("save", { action: "save", studentId: row.studentId, score }, "Mark saved.");
          }}
        >
          <div className="flex flex-col gap-1">
            <Input
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError(undefined);
              }}
              inputMode="numeric"
              aria-label={`Mark for ${row.fullName}`}
              aria-invalid={inputError ? true : undefined}
              className="w-20 font-mono tabular-nums"
            />
            {inputError && <p className="max-w-40 text-xs text-destructive">{inputError}</p>}
          </div>
          <LiveClassification value={draft} />
          <Button type="submit" variant="outline" disabled={pending || score === null || !dirty} aria-busy={busy === "save"}>
            {busy === "save" && <Spinner />}
            Save mark
          </Button>
        </form>
      </td>
      <td className="px-2 py-3 align-top">
        {row.status ? <ResultStatusBadge status={row.status} /> : <span className="text-xs text-muted-foreground">No mark</span>}
        {row.status === "WITHHELD" && row.withheldReason && (
          <p className="mt-1 max-w-48 text-xs text-muted-foreground">{row.withheldReason}</p>
        )}
        {row.score !== null && dirty && (
          <p className="mt-1 max-w-48 text-xs text-muted-foreground">Save the new mark before publishing or withholding.</p>
        )}
      </td>
      <td className="px-2 py-3 align-top">
        <div className="flex justify-end gap-2">
          {row.score !== null && row.status !== "PUBLISHED" && (
            <Button
              disabled={pending || !saved}
              aria-busy={busy === "publish"}
              onClick={() => run("publish", { action: "publish", studentId: row.studentId }, "Result published.")}
            >
              {busy === "publish" && <Spinner />}
              Publish
            </Button>
          )}
          {row.status !== "WITHHELD" && row.score !== null && (
            <WithholdButton
              studentId={row.studentId}
              name={row.fullName}
              disabled={pending || dirty}
              onWithhold={(reason) =>
                run(
                  "withhold",
                  { action: "withhold", studentId: row.studentId, withheldReason: reason },
                  "Result withheld.",
                )
              }
            />
          )}
        </div>
      </td>
    </tr>
  );
}

function LiveClassification({ value }: { value: string }) {
  const score = wholeScore(value);
  const wasValid = useRef(score !== null);
  const [pop, setPop] = useState(false);

  useEffect(() => {
    const valid = score !== null;
    if (valid && !wasValid.current) {
      setPop(true);
      const timer = window.setTimeout(() => setPop(false), 160);
      wasValid.current = true;
      return () => window.clearTimeout(timer);
    }
    wasValid.current = valid;
  }, [score]);

  if (score === null) return null;
  return (
    <span className={pop ? "inline-flex origin-left animate-in zoom-in-95 duration-150 motion-reduce:animate-none" : "inline-flex"}>
      <ClassificationBadge score={score} />
    </span>
  );
}

function WithholdButton({
  studentId,
  name,
  disabled,
  onWithhold,
}: {
  studentId: string;
  name: string;
  disabled: boolean;
  onWithhold: (reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setReason("");
          setError(undefined);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" disabled={disabled} />}>Withhold</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Withhold {name}&apos;s result?</DialogTitle>
          <DialogDescription>
            The student will see &ldquo;Results not yet published.&rdquo; The reason stays on this screen.
          </DialogDescription>
        </DialogHeader>
        <form
          id={`withhold-${studentId}`}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = reason.trim();
            if (trimmed.length < 3) {
              setError("Enter the reason for withholding this result.");
              return;
            }
            setOpen(false);
            onWithhold(trimmed);
          }}
        >
          <FormField id={`reason-${studentId}`} label="Reason" error={error}>
            <Textarea
              id={`reason-${studentId}`}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError(undefined);
              }}
              maxLength={300}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `reason-${studentId}-error` : undefined}
            />
          </FormField>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" form={`withhold-${studentId}`}>
            Withhold result
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function wholeScore(value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const score = Number(value);
  return score <= 100 ? score : null;
}
