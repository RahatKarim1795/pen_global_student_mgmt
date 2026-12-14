import type { AssessmentStatus, EnrolmentStatus, ResultStatus } from "@/generated/prisma/enums";

export const RESULT_STATUS_LABELS: Record<ResultStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  WITHHELD: "Withheld",
};

export const ASSESSMENT_STATUS_LABELS: Record<AssessmentStatus, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  CLOSED: "Closed",
};

export const ENROLMENT_STATUS_LABELS: Record<EnrolmentStatus, string> = {
  ENROLLED: "Enrolled",
  DEFERRED: "Deferred",
  WITHDRAWN: "Withdrawn",
  COMPLETED: "Completed",
};

export function isEnrolmentStatus(value: unknown): value is EnrolmentStatus {
  return typeof value === "string" && value in ENROLMENT_STATUS_LABELS;
}
