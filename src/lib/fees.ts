import { Prisma } from "@/generated/prisma/client";
import { toISODate } from "@/lib/format";

type FeeLike = { amount: Prisma.Decimal; dueDate: Date };
type PaymentLike = { amount: Prisma.Decimal };

export type StudentAccount = {
  totalCharged: Prisma.Decimal;
  totalPaid: Prisma.Decimal;
  // Positive = owed, negative = credit.
  balance: Prisma.Decimal;
  credit: Prisma.Decimal;
  overdueAmount: Prisma.Decimal;
  isOverdue: boolean;
};

// A new year's fee is charged automatically and falls due this many days later.
export const FEE_DUE_DAYS = 30;

const ZERO = new Prisma.Decimal(0);

function sum(items: { amount: Prisma.Decimal }[]): Prisma.Decimal {
  return items.reduce((total, item) => total.plus(item.amount), ZERO);
}

// One running account per student: payments are not tied to a specific fee.
// Overdue = fees whose due date is before `today` add up to more than total paid.
export function computeAccount(
  fees: FeeLike[],
  payments: PaymentLike[],
  today: string,
): StudentAccount {
  const totalCharged = sum(fees);
  const totalPaid = sum(payments);
  const balance = totalCharged.minus(totalPaid);
  const dueSoFar = sum(fees.filter((fee) => toISODate(fee.dueDate) < today));
  const overdueAmount = Prisma.Decimal.max(dueSoFar.minus(totalPaid), ZERO);

  return {
    totalCharged,
    totalPaid,
    balance,
    credit: balance.isNegative() ? balance.negated() : ZERO,
    overdueAmount,
    isOverdue: overdueAmount.greaterThan(0),
  };
}
