import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { EnrolmentStatus } from "@/generated/prisma/enums";
import { FEE_DUE_DAYS } from "@/lib/fees";
import { parseISODate, todayIn } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { nextStudentNumber } from "@/lib/student-number";

const MIN_AGE = 16;

export const studentSchema = z.object({
  fullName: z
    .string({ error: "Enter the student's full name." })
    .trim()
    .min(2, "Enter the student's full name.")
    .max(120, "Name is too long."),
  email: z
    .string({ error: "Enter a valid email address." })
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address.")),
  dateOfBirth: z
    .string({ error: "Enter a valid date of birth." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth."),
  programmeId: z.string({ error: "Choose a programme." }).min(1, "Choose a programme."),
  yearOfStudy: z.coerce
    .number({ error: "Choose a year of study." })
    .int()
    .min(1, "Choose a year of study."),
  status: z.enum(EnrolmentStatus, { error: "Choose an enrolment status." }),
});

export type StudentInput = z.infer<typeof studentSchema>;

type FieldErrors = Partial<Record<keyof StudentInput, string[]>>;

// Rules that need the database or today's date in the institution's timezone.
export async function checkStudentRules(
  input: Pick<StudentInput, "programmeId" | "yearOfStudy"> & Partial<Pick<StudentInput, "dateOfBirth">>,
  today: string,
): Promise<FieldErrors | null> {
  const errors: FieldErrors = {};
  const programme = await prisma.programme.findUnique({ where: { id: input.programmeId } });

  if (!programme) {
    errors.programmeId = ["Choose a programme."];
  } else if (input.yearOfStudy > programme.durationYears) {
    errors.yearOfStudy = [
      `${programme.code} runs for ${programme.durationYears} ${programme.durationYears === 1 ? "year" : "years"}. Choose Year 1${programme.durationYears > 1 ? ` to ${programme.durationYears}` : ""}.`,
    ];
  }

  if (input.dateOfBirth) {
    const [year, month, day] = today.split("-").map(Number);
    const latestDob = `${year - MIN_AGE}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (input.dateOfBirth > today) errors.dateOfBirth = ["Date of birth cannot be in the future."];
    else if (input.dateOfBirth > latestDob) errors.dateOfBirth = [`Students must be at least ${MIN_AGE} years old.`];
    else if (input.dateOfBirth < "1900-01-01") errors.dateOfBirth = ["Enter a valid date of birth."];
  }

  return Object.keys(errors).length ? errors : null;
}

function toStudentData(input: Partial<StudentInput>) {
  const { dateOfBirth, ...rest } = input;
  return { ...rest, ...(dateOfBirth && { dateOfBirth: parseISODate(dateOfBirth) }) };
}

// An Enrolled student is always charged for their current year of study.
// Runs on create, on re-enrolment, and when they move up a year.
async function ensureCurrentYearFee(
  tx: Prisma.TransactionClient,
  student: { id: string; programmeId: string; yearOfStudy: number; status: EnrolmentStatus },
  today: string,
) {
  if (student.status !== EnrolmentStatus.ENROLLED) return null;

  const existing = await tx.studentFee.findUnique({
    where: { studentId_yearOfStudy: { studentId: student.id, yearOfStudy: student.yearOfStudy } },
  });
  if (existing) return null;

  const programme = await tx.programme.findUniqueOrThrow({ where: { id: student.programmeId } });
  return tx.studentFee.create({
    data: {
      studentId: student.id,
      yearOfStudy: student.yearOfStudy,
      amount: programme.annualFee,
      dueDate: parseISODate(today, FEE_DUE_DAYS),
    },
  });
}

export async function createStudent(input: StudentInput, timezone: string) {
  const today = todayIn(timezone);
  return prisma.$transaction(async (tx) => {
    const studentNumber = await nextStudentNumber(tx, Number(today.slice(0, 4)));
    const student = await tx.student.create({
      data: { ...input, dateOfBirth: parseISODate(input.dateOfBirth), studentNumber },
    });
    const fee = await ensureCurrentYearFee(tx, student, today);
    return { student, feeCreated: fee !== null };
  });
}

export async function updateStudent(id: string, input: Partial<StudentInput>, timezone: string) {
  const today = todayIn(timezone);
  return prisma.$transaction(async (tx) => {
    const student = await tx.student.update({ where: { id }, data: toStudentData(input) });
    const fee = await ensureCurrentYearFee(tx, student, today);
    return { student, feeCreated: fee !== null };
  });
}

export function buildStudentWhere(filters: {
  q?: string;
  programme?: string;
  status?: EnrolmentStatus;
}): Prisma.StudentWhereInput {
  const q = filters.q?.trim();
  return {
    ...(q && {
      OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { studentNumber: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(filters.programme && { programme: { code: filters.programme } }),
    ...(filters.status && { status: filters.status }),
  };
}
