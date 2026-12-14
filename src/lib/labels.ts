import type { EnrolmentStatus } from "@/generated/prisma/enums";

export const ENROLMENT_STATUS_LABELS: Record<EnrolmentStatus, string> = {
  ENROLLED: "Enrolled",
  DEFERRED: "Deferred",
  WITHDRAWN: "Withdrawn",
  COMPLETED: "Completed",
};

export function isEnrolmentStatus(value: unknown): value is EnrolmentStatus {
  return typeof value === "string" && value in ENROLMENT_STATUS_LABELS;
}
