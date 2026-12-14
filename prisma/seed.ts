import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import {
  AssessmentStatus,
  EnrolmentStatus,
  PrismaClient,
  ResultStatus,
} from "../src/generated/prisma/client";
import { nextStudentNumber } from "../src/lib/student-number";
import { isLate } from "../src/lib/submissions";

// Demo data for the Registry module. All dates are relative to today so fee and
// deadline states (overdue, not yet due, late) stay meaningful whenever it runs.
// Re-running wipes and reloads everything except Settings.

const prisma = new PrismaClient();
const HOUR = 60 * 60 * 1000;
const THIS_YEAR = new Date().getUTCFullYear();

function dateOnly(daysFromToday: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromToday),
  );
}

function deadlineIn(days: number): Date {
  return new Date(dateOnly(days).getTime() + 17 * HOUR);
}

const programmes = [
  { code: "BSC-CS", name: "BSc (Hons) Computer Science", durationYears: 3, annualFee: "9250.00" },
  { code: "MSC-DS", name: "MSc Data Science", durationYears: 1, annualFee: "12000.00" },
] as const;

type ProgrammeCode = (typeof programmes)[number]["code"];

const modules: { code: string; title: string; programme: ProgrammeCode; yearOfStudy: number }[] = [
  { code: "CS1101", title: "Programming Fundamentals", programme: "BSC-CS", yearOfStudy: 1 },
  { code: "CS1102", title: "Database Systems", programme: "BSC-CS", yearOfStudy: 1 },
  { code: "CS2201", title: "Web Application Development", programme: "BSC-CS", yearOfStudy: 2 },
  { code: "DS7101", title: "Machine Learning", programme: "MSC-DS", yearOfStudy: 1 },
  { code: "DS7102", title: "Data Ethics and Governance", programme: "MSC-DS", yearOfStudy: 1 },
];

const assessments = [
  { key: "cs1101-cw1", module: "CS1101", title: "Coursework 1: Python Basics", deadlineInDays: 7, status: AssessmentStatus.OPEN },
  { key: "cs1102-report", module: "CS1102", title: "Database Design Report", deadlineInDays: -3, status: AssessmentStatus.OPEN },
  { key: "cs2201-project", module: "CS2201", title: "Group Website Project", deadlineInDays: -20, status: AssessmentStatus.CLOSED },
  { key: "ds7101-a1", module: "DS7101", title: "Assignment 1: Regression Models", deadlineInDays: -5, status: AssessmentStatus.OPEN },
  { key: "ds7102-essay", module: "DS7102", title: "Ethics Essay", deadlineInDays: 21, status: AssessmentStatus.DRAFT },
] as const;

type AssessmentKey = (typeof assessments)[number]["key"];

type SeedStudent = {
  key: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  programme: ProgrammeCode;
  yearOfStudy: number;
  status: EnrolmentStatus;
  fees: { yearOfStudy: number; dueInDays: number; amount?: string; adjustmentNote?: string }[];
  payments: { amount: string; paidInDays: number }[];
};

const students: SeedStudent[] = [
  {
    // Fully paid
    key: "amelia", fullName: "Amelia Clarke", email: "amelia.clarke@student.example.ac.uk",
    dateOfBirth: "2007-03-14", programme: "BSC-CS", yearOfStudy: 1, status: EnrolmentStatus.ENROLLED,
    fees: [{ yearOfStudy: 1, dueInDays: -60 }],
    payments: [{ amount: "9250.00", paidInDays: -70 }],
  },
  {
    // Partly paid and overdue; results withheld
    key: "oliver", fullName: "Oliver Bennett", email: "oliver.bennett@student.example.ac.uk",
    dateOfBirth: "2006-11-02", programme: "BSC-CS", yearOfStudy: 1, status: EnrolmentStatus.ENROLLED,
    fees: [{ yearOfStudy: 1, dueInDays: -60 }],
    payments: [{ amount: "3000.00", paidInDays: -65 }],
  },
  {
    // Year 1 paid, Year 2 partly paid but not yet due
    key: "priya", fullName: "Priya Sharma", email: "priya.sharma@student.example.ac.uk",
    dateOfBirth: "2005-07-21", programme: "BSC-CS", yearOfStudy: 2, status: EnrolmentStatus.ENROLLED,
    fees: [{ yearOfStudy: 1, dueInDays: -425 }, { yearOfStudy: 2, dueInDays: 30 }],
    payments: [{ amount: "9250.00", paidInDays: -430 }, { amount: "2000.00", paidInDays: -20 }],
  },
  {
    // Deferred with an overdue balance from Year 1
    key: "james", fullName: "James O'Connor", email: "james.oconnor@student.example.ac.uk",
    dateOfBirth: "2005-01-30", programme: "BSC-CS", yearOfStudy: 2, status: EnrolmentStatus.DEFERRED,
    fees: [{ yearOfStudy: 1, dueInDays: -425 }],
    payments: [{ amount: "8000.00", paidInDays: -400 }],
  },
  {
    // Scholarship-adjusted fee, overpaid (credit)
    key: "fatima", fullName: "Fatima Rahman", email: "fatima.rahman@student.example.ac.uk",
    dateOfBirth: "1999-09-05", programme: "MSC-DS", yearOfStudy: 1, status: EnrolmentStatus.ENROLLED,
    fees: [{ yearOfStudy: 1, dueInDays: -45, amount: "9600.00", adjustmentNote: "20% international merit scholarship" }],
    payments: [{ amount: "10000.00", paidInDays: -50 }],
  },
  {
    // Withdrawn with an overdue balance
    key: "daniel", fullName: "Daniel Kim", email: "daniel.kim@student.example.ac.uk",
    dateOfBirth: "1998-04-18", programme: "MSC-DS", yearOfStudy: 1, status: EnrolmentStatus.WITHDRAWN,
    fees: [{ yearOfStudy: 1, dueInDays: -45 }],
    payments: [{ amount: "2000.00", paidInDays: -60 }],
  },
  {
    // Completed, all three years paid
    key: "sophie", fullName: "Sophie Turner", email: "sophie.turner@student.example.ac.uk",
    dateOfBirth: "2004-02-11", programme: "BSC-CS", yearOfStudy: 3, status: EnrolmentStatus.COMPLETED,
    fees: [{ yearOfStudy: 1, dueInDays: -790 }, { yearOfStudy: 2, dueInDays: -425 }, { yearOfStudy: 3, dueInDays: -60 }],
    payments: [
      { amount: "9250.00", paidInDays: -800 },
      { amount: "9250.00", paidInDays: -430 },
      { amount: "9250.00", paidInDays: -70 },
    ],
  },
  {
    // Fee not yet due, nothing paid
    key: "noah", fullName: "Noah Williams", email: "noah.williams@student.example.ac.uk",
    dateOfBirth: "2000-12-01", programme: "MSC-DS", yearOfStudy: 1, status: EnrolmentStatus.ENROLLED,
    fees: [{ yearOfStudy: 1, dueInDays: 14 }],
    payments: [],
  },
];

// Submission time is relative to the assessment deadline (negative = before).
const submissions: { assessment: AssessmentKey; student: string; hoursFromDeadline: number; attemptCount: number }[] = [
  { assessment: "cs1101-cw1", student: "amelia", hoursFromDeadline: -8 * 24, attemptCount: 2 },
  { assessment: "cs1102-report", student: "amelia", hoursFromDeadline: -26, attemptCount: 1 },
  { assessment: "cs1102-report", student: "oliver", hoursFromDeadline: 49, attemptCount: 1 },
  { assessment: "cs2201-project", student: "priya", hoursFromDeadline: -50, attemptCount: 1 },
  { assessment: "ds7101-a1", student: "fatima", hoursFromDeadline: -20, attemptCount: 1 },
  { assessment: "ds7101-a1", student: "noah", hoursFromDeadline: 30, attemptCount: 2 },
];

const grades: { assessment: AssessmentKey; student: string; score: number; status: ResultStatus; withheldReason?: string }[] = [
  { assessment: "cs1102-report", student: "amelia", score: 72, status: ResultStatus.PUBLISHED },
  { assessment: "cs1102-report", student: "oliver", score: 38, status: ResultStatus.WITHHELD, withheldReason: "Outstanding tuition fees - refer to Registry" },
  { assessment: "cs2201-project", student: "priya", score: 64, status: ResultStatus.PUBLISHED },
  { assessment: "cs2201-project", student: "james", score: 0, status: ResultStatus.DRAFT },
  { assessment: "ds7101-a1", student: "fatima", score: 55, status: ResultStatus.PUBLISHED },
  { assessment: "ds7101-a1", student: "noah", score: 47, status: ResultStatus.DRAFT },
];

// Minimal single-page PDF so seeded submissions can be downloaded.
function makePdf(lines: string[]): Buffer {
  const escape = (text: string) => text.replace(/[()\\]/g, (char) => `\\${char}`);
  const content = `BT /F1 14 Tf 72 740 Td 22 TL ${lines.map((line) => `(${escape(line)}) '`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

function getBucket() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    .storage.from(process.env.SUPABASE_STORAGE_BUCKET ?? "submissions");
}

async function reset() {
  await prisma.grade.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.module.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.studentFee.deleteMany();
  await prisma.student.deleteMany();
  await prisma.programme.deleteMany();
  await prisma.studentIdSequence.deleteMany();
}

async function main() {
  const bucket = getBucket();

  await reset();
  await prisma.settings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });

  const programmeByCode = new Map<string, { id: string; annualFee: string }>();
  for (const programme of programmes) {
    const created = await prisma.programme.create({ data: programme });
    programmeByCode.set(programme.code, { id: created.id, annualFee: programme.annualFee });
  }

  const moduleByCode = new Map<string, string>();
  for (const { programme, ...module } of modules) {
    const created = await prisma.module.create({
      data: { ...module, programmeId: programmeByCode.get(programme)!.id },
    });
    moduleByCode.set(module.code, created.id);
  }

  const assessmentByKey = new Map<string, { id: string; deadline: Date }>();
  for (const { key, module, deadlineInDays, ...assessment } of assessments) {
    const deadline = deadlineIn(deadlineInDays);
    const created = await prisma.assessment.create({
      data: { ...assessment, deadline, moduleId: moduleByCode.get(module)! },
    });
    assessmentByKey.set(key, { id: created.id, deadline });
  }

  let paymentRef = 1000;
  const studentByKey = new Map<string, { id: string; studentNumber: string }>();
  for (const student of students) {
    const programme = programmeByCode.get(student.programme)!;
    const intakeYear = THIS_YEAR - (student.yearOfStudy - 1);

    const created = await prisma.$transaction(async (tx) => {
      const studentNumber = await nextStudentNumber(tx, intakeYear);
      return tx.student.create({
        data: {
          studentNumber,
          fullName: student.fullName,
          email: student.email,
          dateOfBirth: new Date(`${student.dateOfBirth}T00:00:00Z`),
          programmeId: programme.id,
          yearOfStudy: student.yearOfStudy,
          status: student.status,
          createdAt: new Date(Date.UTC(intakeYear, 8, 15)),
          fees: {
            create: student.fees.map((fee) => ({
              yearOfStudy: fee.yearOfStudy,
              amount: fee.amount ?? programme.annualFee,
              adjustmentNote: fee.adjustmentNote,
              dueDate: dateOnly(fee.dueInDays),
            })),
          },
          payments: {
            create: student.payments.map((payment) => ({
              reference: `BACS-${++paymentRef}`,
              amount: payment.amount,
              paidAt: dateOnly(payment.paidInDays),
            })),
          },
        },
      });
    });
    studentByKey.set(student.key, { id: created.id, studentNumber: created.studentNumber });
  }

  for (const submission of submissions) {
    const assessment = assessmentByKey.get(submission.assessment)!;
    const student = studentByKey.get(submission.student)!;
    const submittedAt = new Date(assessment.deadline.getTime() + submission.hoursFromDeadline * HOUR);
    const fileName = `${student.studentNumber}_${submission.assessment}.pdf`;
    const storageKey = `seed/${submission.assessment}/${student.studentNumber}.pdf`;
    const file = makePdf([
      "Demo submission (seed data)",
      `Student: ${student.studentNumber}`,
      `Assessment: ${submission.assessment}`,
      `Attempt: ${submission.attemptCount}`,
    ]);

    const { error } = await bucket.upload(storageKey, file, {
      contentType: "application/pdf",
      upsert: true,
    });
    if (error) throw new Error(`Upload failed for ${storageKey}: ${error.message}`);

    await prisma.submission.create({
      data: {
        assessmentId: assessment.id,
        studentId: student.id,
        fileName,
        storageKey,
        mimeType: "application/pdf",
        fileSize: file.length,
        attemptCount: submission.attemptCount,
        isLate: isLate(submittedAt, assessment.deadline),
        submittedAt,
      },
    });
  }

  for (const grade of grades) {
    await prisma.grade.create({
      data: {
        assessmentId: assessmentByKey.get(grade.assessment)!.id,
        studentId: studentByKey.get(grade.student)!.id,
        score: grade.score,
        status: grade.status,
        withheldReason: grade.withheldReason,
        publishedAt: grade.status === ResultStatus.PUBLISHED ? new Date() : null,
      },
    });
  }

  console.log(
    `Seeded ${programmes.length} programmes, ${modules.length} modules, ${assessments.length} assessments, ` +
      `${students.length} students, ${submissions.length} submissions, ${grades.length} grades.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
