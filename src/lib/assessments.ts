import "server-only";
import { z } from "zod";
import { AssessmentStatus } from "@/generated/prisma/enums";
import { zonedDateTimeToDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const assessmentSchema = z.object({
  moduleId: z.string({ error: "Choose a module." }).min(1, "Choose a module."),
  title: z.string({ error: "Enter a title." }).trim().min(2, "Enter a title.").max(120, "Title is too long."),
  deadline: z
    .string({ error: "Enter a deadline." })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter a deadline."),
  status: z.enum(AssessmentStatus, { error: "Choose a status." }),
});

export const assessmentStatusSchema = z.object({
  status: z.enum(AssessmentStatus, { error: "Choose a status." }),
});

export type AssessmentInput = z.infer<typeof assessmentSchema>;

type FieldErrors = Partial<Record<keyof AssessmentInput, string[]>>;

export async function createAssessment(
  input: AssessmentInput,
  timezone: string,
): Promise<{ assessment: { id: string } } | { fieldErrors: FieldErrors }> {
  const courseModule = await prisma.module.findUnique({ where: { id: input.moduleId } });
  if (!courseModule) return { fieldErrors: { moduleId: ["Choose a module."] } };

  const deadline = zonedDateTimeToDate(input.deadline, timezone);
  if (!deadline) return { fieldErrors: { deadline: ["Enter a valid deadline."] } };

  const assessment = await prisma.assessment.create({
    data: { moduleId: input.moduleId, title: input.title, deadline, status: input.status },
  });
  return { assessment };
}
