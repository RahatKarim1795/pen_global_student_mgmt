import type { Prisma } from "@/generated/prisma/client";

export function formatStudentNumber(year: number, sequence: number): string {
  return `SMS-${year}-${String(sequence).padStart(4, "0")}`;
}

// Must run inside the same transaction that creates the student, so a failed
// insert doesn't burn a number. The upsert is a single atomic INSERT ... ON CONFLICT.
export async function nextStudentNumber(
  tx: Prisma.TransactionClient,
  year: number,
): Promise<string> {
  const row = await tx.studentIdSequence.upsert({
    where: { year },
    create: { year, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });
  return formatStudentNumber(year, row.lastValue);
}
