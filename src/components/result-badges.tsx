import { StatusBadge, type Tone } from "@/components/status-badge";
import type { AssessmentStatus, ResultStatus } from "@/generated/prisma/enums";
import { classify, type Classification } from "@/lib/grades";
import { ASSESSMENT_STATUS_LABELS, RESULT_STATUS_LABELS } from "@/lib/labels";

const classificationTones: Record<Classification, Tone> = {
  Distinction: "gold",
  Merit: "pine",
  Pass: "ink",
  Fail: "rose",
};

export function ClassificationBadge({ score }: { score: number }) {
  const classification = classify(score);
  return <StatusBadge tone={classificationTones[classification]}>{classification}</StatusBadge>;
}

const resultTones: Record<ResultStatus, Tone> = {
  PUBLISHED: "pine",
  DRAFT: "ink",
  WITHHELD: "amber",
};

export function ResultStatusBadge({ status }: { status: ResultStatus }) {
  return <StatusBadge tone={resultTones[status]}>{RESULT_STATUS_LABELS[status]}</StatusBadge>;
}

const assessmentTones: Record<AssessmentStatus, Tone> = {
  OPEN: "pine",
  CLOSED: "ink",
  DRAFT: "ink",
};

export function AssessmentStatusBadge({ status }: { status: AssessmentStatus }) {
  return <StatusBadge tone={assessmentTones[status]}>{ASSESSMENT_STATUS_LABELS[status]}</StatusBadge>;
}

export function SubmissionBadge({ state }: { state: "on-time" | "late" | "missing" }) {
  if (state === "on-time") return <StatusBadge tone="pine">On time</StatusBadge>;
  if (state === "late") return <StatusBadge tone="amber">Late</StatusBadge>;
  return <StatusBadge tone="ink">Missing</StatusBadge>;
}
