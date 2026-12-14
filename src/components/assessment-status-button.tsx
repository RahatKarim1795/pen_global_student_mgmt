"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import type { AssessmentStatus } from "@/generated/prisma/enums";

export function AssessmentStatusButton({ id, status }: { id: string; status: AssessmentStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: AssessmentStatus = status === "OPEN" ? "CLOSED" : "OPEN";
  const label =
    status === "DRAFT" ? "Open assessment" : status === "OPEN" ? "Close assessment" : "Reopen assessment";

  function change() {
    startTransition(async () => {
      const res = await fetch(`/api/assessments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error ?? "Could not change the assessment. Please try again.");
        return;
      }
      toast.success(next === "OPEN" ? "Assessment opened." : "Assessment closed.");
      router.refresh();
    });
  }

  return (
    <Button
      variant={status === "DRAFT" ? "default" : "outline"}
      disabled={pending}
      aria-busy={pending}
      onClick={change}
      className="w-full sm:w-auto"
    >
      {pending && <Spinner />}
      {label}
    </Button>
  );
}
