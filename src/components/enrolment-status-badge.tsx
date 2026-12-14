import { StatusBadge, type Tone } from "@/components/status-badge";
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";

const tones: Record<EnrolmentStatus, Tone> = {
  ENROLLED: "pine",
  DEFERRED: "amber",
  WITHDRAWN: "rose",
  COMPLETED: "ink",
};

export function EnrolmentStatusBadge({ status }: { status: EnrolmentStatus }) {
  return <StatusBadge tone={tones[status]}>{ENROLMENT_STATUS_LABELS[status]}</StatusBadge>;
}
