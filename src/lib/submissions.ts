export const ALLOWED_FILE_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export function isLate(submittedAt: Date, deadline: Date): boolean {
  return submittedAt.getTime() > deadline.getTime();
}

export type HandInState = "on-time" | "late" | "missing" | "pending";

export function handInState(
  submission: { isLate: boolean } | undefined,
  deadline: Date,
  now = new Date(),
): HandInState {
  if (submission) return submission.isLate ? "late" : "on-time";
  return deadline.getTime() < now.getTime() ? "missing" : "pending";
}

// MIME type and extension must agree. A renamed file is rejected.
export function checkSubmissionFile(file: { name: string; type: string; size: number }): string | null {
  if (file.size <= 0) return "The file is empty.";
  if (file.size > MAX_FILE_SIZE_BYTES) return "The file must be 10 MB or smaller.";
  const expected = ALLOWED_FILE_TYPES[file.type];
  const actual = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0];
  if (!expected || actual !== expected) return "Upload a PDF or DOCX file.";
  return null;
}
