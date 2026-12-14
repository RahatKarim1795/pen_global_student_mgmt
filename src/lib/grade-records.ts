import "server-only";
import { z } from "zod";
import { ResultStatus } from "@/generated/prisma/enums";
import { MAX_SCORE, MIN_SCORE } from "@/lib/grades";
import { prisma } from "@/lib/prisma";

const studentId = z.string().min(1, "Choose a student.");

export const gradeRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    studentId,
    score: z
      .number({ error: "Enter a mark from 0 to 100." })
      .refine(
        (value) => Number.isInteger(value) && value >= MIN_SCORE && value <= MAX_SCORE,
        "Enter a whole number from 0 to 100.",
      ),
  }),
  z.object({ action: z.literal("publish"), studentId }),
  z.object({
    action: z.literal("withhold"),
    studentId,
    withheldReason: z
      .string({ error: "Enter the reason for withholding this result." })
      .trim()
      .min(3, "Enter the reason for withholding this result.")
      .max(300, "Keep the reason under 300 characters."),
  }),
]);

export type GradeRequest = z.infer<typeof gradeRequestSchema>;

type Failure = { status: number; error: string };

async function studentOnAssessment(assessmentId: string, studentId: string): Promise<Failure | null> {
  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: { module: true },
  });
  if (!assessment) return { status: 404, error: "Assessment not found." };

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) return { status: 404, error: "Student not found." };

  const onModule =
    student.programmeId === assessment.module.programmeId &&
    student.yearOfStudy === assessment.module.yearOfStudy;
  if (onModule) return null;

  const submission = await prisma.submission.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId } },
    select: { id: true },
  });
  return submission ? null : { status: 404, error: "This student is not on this assessment." };
}

export async function saveGrade(assessmentId: string, studentId: string, score: number) {
  const denied = await studentOnAssessment(assessmentId, studentId);
  if (denied) return denied;

  const existing = await prisma.grade.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId } },
  });
  const republish = existing !== null && existing.status !== ResultStatus.DRAFT;
  const grade = await prisma.grade.upsert({
    where: { assessmentId_studentId: { assessmentId, studentId } },
    create: { assessmentId, studentId, score, status: ResultStatus.DRAFT },
    update: {
      score,
      ...(republish ? { status: ResultStatus.DRAFT, withheldReason: null, publishedAt: null } : {}),
    },
  });
  return { grade, republish };
}

export async function publishGrade(assessmentId: string, studentId: string) {
  const denied = await studentOnAssessment(assessmentId, studentId);
  if (denied) return denied;

  const existing = await prisma.grade.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId } },
  });
  if (!existing) return { status: 404, error: "Enter a mark before publishing." };

  const grade = await prisma.grade.update({
    where: { id: existing.id },
    data: { status: ResultStatus.PUBLISHED, publishedAt: new Date(), withheldReason: null },
  });
  return { grade, republish: false };
}

export async function withholdGrade(assessmentId: string, studentId: string, withheldReason: string) {
  const denied = await studentOnAssessment(assessmentId, studentId);
  if (denied) return denied;

  const existing = await prisma.grade.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId } },
  });
  if (!existing) return { status: 404, error: "Enter a mark before withholding it." };

  const grade = await prisma.grade.update({
    where: { id: existing.id },
    data: { status: ResultStatus.WITHHELD, withheldReason, publishedAt: null },
  });
  return { grade, republish: false };
}
