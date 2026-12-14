import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { parseISODate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

const amountPattern = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;

function amountSchema(allowZero: boolean) {
  return z
    .string({ error: "Enter an amount." })
    .trim()
    .refine((value) => amountPattern.test(value), "Enter an amount like 250 or 250.00.")
    .refine((value) => allowZero || Number(value) > 0, "Enter an amount greater than zero.")
    .refine((value) => Number(value) <= 999_999.99, "Amount is too large.");
}

export const paymentSchema = z.object({
  amount: amountSchema(false),
  paidAt: z
    .string({ error: "Enter the date the payment was made." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the date the payment was made."),
  reference: z
    .string({ error: "Enter the payment reference." })
    .trim()
    .min(2, "Enter the payment reference.")
    .max(40, "Reference is too long."),
});

export const feeSchema = z.object({
  amount: amountSchema(true),
  adjustmentNote: z
    .string({ error: "Enter a note or leave it blank." })
    .trim()
    .max(300, "Keep the note under 300 characters."),
});

export type PaymentInput = z.infer<typeof paymentSchema>;
export type FeeInput = z.infer<typeof feeSchema>;

export function paymentDateError(paidAt: string, today: string): string | null {
  return paidAt > today ? "Payment date cannot be in the future." : null;
}

function paymentData(input: PaymentInput) {
  return {
    reference: input.reference,
    amount: new Prisma.Decimal(input.amount),
    paidAt: parseISODate(input.paidAt),
  };
}

export function createPayment(studentId: string, input: PaymentInput) {
  return prisma.payment.create({ data: { studentId, ...paymentData(input) } });
}

export function updatePayment(id: string, input: PaymentInput) {
  return prisma.payment.update({ where: { id }, data: paymentData(input) });
}

export function deletePayment(id: string) {
  return prisma.payment.delete({ where: { id } });
}

export function updateFee(id: string, input: FeeInput) {
  return prisma.studentFee.update({
    where: { id },
    data: {
      amount: new Prisma.Decimal(input.amount),
      adjustmentNote: input.adjustmentNote || null,
    },
  });
}
