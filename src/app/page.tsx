import { GraduationCapIcon } from "lucide-react";
import { Suspense } from "react";
import { mainEnter } from "@/components/page-main";
import { RolePicker } from "@/components/role-picker";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

const roadmap = [
  "Single sign-on for staff and students",
  "Audit trail of who changed fees, payments and grades",
  "Fee instalment plans and refunds",
  "Submission history with every uploaded version",
  "Bulk student import and email notifications",
];

export default function Home() {
  return (
    <main
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-4 py-10 sm:px-6 sm:py-16",
        mainEnter,
      )}
    >
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <GraduationCapIcon className="size-4" />
          Student Management System
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Registry</h1>
        <p className="max-w-[65ch] text-muted-foreground">
          Enrolment, fees, coursework submission and results in one place; this demo switches
          role instead of signing in.
        </p>
      </header>

      <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-muted" />}>
        <StudentRolePicker />
      </Suspense>

      <section className="space-y-2 text-sm">
        <h2 className="font-medium">Coming next</h2>
        <ul className="grid list-disc gap-1 pl-5 text-muted-foreground marker:text-border sm:grid-cols-2">
          {roadmap.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

async function StudentRolePicker() {
  const students = await prisma.student.findMany({
    select: { id: true, fullName: true, studentNumber: true, status: true },
    orderBy: { fullName: "asc" },
  });

  return (
    <RolePicker
      students={students.map((student) => ({
        id: student.id,
        fullName: student.fullName,
        studentNumber: student.studentNumber,
        statusLabel: ENROLMENT_STATUS_LABELS[student.status],
      }))}
    />
  );
}
