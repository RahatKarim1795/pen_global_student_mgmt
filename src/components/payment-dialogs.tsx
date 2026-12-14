"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactElement } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Spinner } from "@/components/spinner";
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

type FieldErrors = Record<string, string[] | undefined>;

function useSave(url: string, method: string, onSaved: (json: { id?: string }) => void) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});

  function save(body: unknown) {
    startTransition(async () => {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        if (!json.fieldErrors) toast.error(json.error ?? "Could not save. Please try again.");
        return;
      }
      setErrors({});
      onSaved(json);
    });
  }

  return { pending, errors, setErrors, save };
}

function fieldProps(id: string, errors: FieldErrors) {
  const message = errors[id]?.[0];
  return {
    error: message,
    invalid: message ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {},
  };
}

export function RecordPaymentButton({
  studentId,
  today,
  currency,
}: {
  studentId: string;
  today: string;
  currency: string;
}) {
  return (
    <PaymentDialog
      title="Record payment"
      description="The balance updates as soon as the payment is saved."
      url={`/api/students/${studentId}/payments`}
      method="POST"
      today={today}
      currency={currency}
      formId={`payment-new-${studentId}`}
      trigger={<Button className="w-full sm:w-auto">Record payment</Button>}
      saved={(id) => {
        toast.success("Payment recorded.");
        return `/staff/students/${studentId}?payment=${id}`;
      }}
    />
  );
}

export function EditPaymentButton({
  studentId,
  today,
  currency,
  payment,
}: {
  studentId: string;
  today: string;
  currency: string;
  payment: { id: string; amount: string; paidAt: string; reference: string };
}) {
  return (
    <PaymentDialog
      title="Edit payment"
      description="The balance updates as soon as the payment is saved."
      url={`/api/payments/${payment.id}`}
      method="PATCH"
      today={today}
      currency={currency}
      payment={payment}
      formId={`payment-${payment.id}`}
      trigger={<Button variant="outline">Edit</Button>}
      saved={() => {
        toast.success("Payment updated.");
        return `/staff/students/${studentId}`;
      }}
    />
  );
}

function PaymentDialog({
  title,
  description,
  url,
  method,
  today,
  currency,
  payment,
  formId,
  trigger,
  saved,
}: {
  title: string;
  description: string;
  url: string;
  method: string;
  today: string;
  currency: string;
  payment?: { amount: string; paidAt: string; reference: string };
  formId: string;
  trigger: ReactElement;
  saved: (id: string) => string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const { pending, errors, setErrors, save } = useSave(url, method, (json) => {
    setOpen(false);
    router.replace(saved(json.id ?? ""));
    router.refresh();
  });
  const amount = fieldProps("amount", errors);
  const paidAt = fieldProps("paidAt", errors);
  const reference = fieldProps("reference", errors);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        setErrors({});
        if (next) formRef.current?.reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            save({
              amount: String(form.get("amount") ?? ""),
              paidAt: String(form.get("paidAt") ?? ""),
              reference: String(form.get("reference") ?? ""),
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id={`${formId}-amount`} label="Amount" helper={`Recorded in ${currency}.`} error={amount.error}>
              <Input
                id={`${formId}-amount`}
                name="amount"
                inputMode="decimal"
                required
                defaultValue={payment?.amount}
                className="font-mono tabular-nums"
                {...amount.invalid}
                aria-describedby={amount.error ? `${formId}-amount-error` : undefined}
              />
            </FormField>
            <FormField id={`${formId}-paidAt`} label="Date" error={paidAt.error}>
              <Input
                id={`${formId}-paidAt`}
                name="paidAt"
                type="date"
                required
                max={today}
                defaultValue={payment?.paidAt ?? today}
                className="font-mono tabular-nums"
                {...paidAt.invalid}
                aria-describedby={paidAt.error ? `${formId}-paidAt-error` : undefined}
              />
            </FormField>
          </div>
          <FormField id={`${formId}-reference`} label="Reference" error={reference.error}>
            <Input
              id={`${formId}-reference`}
              name="reference"
              required
              maxLength={40}
              autoComplete="off"
              defaultValue={payment?.reference}
              className="font-mono"
              {...reference.invalid}
              aria-describedby={reference.error ? `${formId}-reference-error` : undefined}
            />
          </FormField>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} disabled={pending} aria-busy={pending}>
            {pending && <Spinner />}
            {payment ? "Save changes" : "Record payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeletePaymentButton({ id, reference }: { id: string; reference: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const res = await fetch(`/api/payments/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error ?? "Could not delete the payment. Please try again.");
        return;
      }
      setOpen(false);
      toast.success("Payment deleted.");
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger render={<Button variant="destructive" />}>Delete</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete payment {reference}?</DialogTitle>
          <DialogDescription>
            This removes the payment from the student&apos;s account. The balance updates straight away.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button variant="destructive" disabled={pending} aria-busy={pending} onClick={remove}>
            {pending && <Spinner />}
            Delete payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditFeeButton({
  fee,
}: {
  fee: { id: string; yearOfStudy: number; amount: string; adjustmentNote: string };
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const formId = `fee-${fee.id}`;
  const [open, setOpen] = useState(false);
  const { pending, errors, setErrors, save } = useSave(`/api/fees/${fee.id}`, "PATCH", () => {
    setOpen(false);
    toast.success("Fee updated.");
    router.refresh();
  });
  const amount = fieldProps("amount", errors);
  const note = fieldProps("adjustmentNote", errors);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        setErrors({});
        if (next) formRef.current?.reset();
      }}
    >
      <DialogTrigger render={<Button variant="outline" className="mt-3" />}>Edit fee</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Year {fee.yearOfStudy} fee</DialogTitle>
          <DialogDescription>Changing the amount updates the outstanding balance.</DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            save({
              amount: String(form.get("amount") ?? ""),
              adjustmentNote: String(form.get("adjustmentNote") ?? ""),
            });
          }}
        >
          <FormField id={`${formId}-amount`} label="Amount" error={amount.error}>
            <Input
              id={`${formId}-amount`}
              name="amount"
              inputMode="decimal"
              required
              defaultValue={fee.amount}
              className="font-mono tabular-nums"
              {...amount.invalid}
              aria-describedby={amount.error ? `${formId}-amount-error` : undefined}
            />
          </FormField>
          <FormField id={`${formId}-note`} label="Adjustment note" optional error={note.error}>
            <Textarea
              id={`${formId}-note`}
              name="adjustmentNote"
              maxLength={300}
              defaultValue={fee.adjustmentNote}
              {...note.invalid}
              aria-describedby={note.error ? `${formId}-note-error` : undefined}
            />
          </FormField>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} disabled={pending} aria-busy={pending}>
            {pending && <Spinner />}
            Save fee
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
