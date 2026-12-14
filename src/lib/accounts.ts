import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { computeAccount } from "@/lib/fees";
import { todayIn } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

const amountAndDue = { select: { amount: true, dueDate: true } } as const;
const amountOnly = { select: { amount: true } } as const;

export async function getStudentAccount(studentId: string) {
  const [settings, fees, payments] = await Promise.all([
    getSettings(),
    prisma.studentFee.findMany({ where: { studentId }, ...amountAndDue }),
    prisma.payment.findMany({ where: { studentId }, ...amountOnly }),
  ]);
  return computeAccount(fees, payments, todayIn(settings.timezone));
}

export async function listStudentAccounts(where: Prisma.StudentWhereInput = {}) {
  const [settings, students] = await Promise.all([
    getSettings(),
    prisma.student.findMany({
      where,
      include: {
        programme: { select: { code: true, name: true } },
        fees: amountAndDue,
        payments: amountOnly,
      },
      orderBy: { fullName: "asc" },
    }),
  ]);
  const today = todayIn(settings.timezone);

  return students.map(({ fees, payments, ...student }) => ({
    student,
    account: computeAccount(fees, payments, today),
  }));
}
