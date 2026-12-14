import { Badge } from "@/components/ui/badge";
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";

const variants = {
  ENROLLED: "default",
  DEFERRED: "outline",
  WITHDRAWN: "destructive",
  COMPLETED: "secondary",
} as const;

export function EnrolmentStatusBadge({ status }: { status: EnrolmentStatus }) {
  return <Badge variant={variants[status]}>{ENROLMENT_STATUS_LABELS[status]}</Badge>;
}
