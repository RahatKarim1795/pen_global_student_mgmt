"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";

const items = (Object.keys(ENROLMENT_STATUS_LABELS) as EnrolmentStatus[]).map((status) => ({
  value: status,
  label: ENROLMENT_STATUS_LABELS[status],
}));

export function StudentStatusForm({
  studentId,
  current,
}: {
  studentId: string;
  current: EnrolmentStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<EnrolmentStatus>(current);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error ?? "Could not change the status. Please try again.");
        return;
      }
      toast.success(
        json.feeCreated
          ? `Status changed to ${ENROLMENT_STATUS_LABELS[status]}. This year's fee has been charged.`
          : `Status changed to ${ENROLMENT_STATUS_LABELS[status]}.`,
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-1.5 sm:w-48">
        <Label htmlFor="status-change">Enrolment status</Label>
        <Select items={items} value={status} onValueChange={(next) => next && setStatus(next as EnrolmentStatus)}>
          <SelectTrigger id="status-change" className="w-full">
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
      <Button
        variant="outline"
        disabled={pending || status === current}
        aria-busy={pending}
        onClick={save}
        className="w-full sm:w-auto"
      >
        {pending && <Spinner />}
        Change status
      </Button>
    </div>
  );
}
