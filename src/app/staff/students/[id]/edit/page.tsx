import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { StudentForm } from "@/components/student-form";
import { Card, CardContent } from "@/components/ui/card";
import { FEE_DUE_DAYS } from "@/lib/fees";
import { formatMoney, toISODate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export default function EditStudentPage({ params }: PageProps<"/staff/students/[id]/edit">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <EditStudent params={params} />
    </Suspense>
  );
}

async function EditStudent({ params }: Pick<PageProps<"/staff/students/[id]/edit">, "params">) {
  const { id } = await params;
  const [settings, programmes, student] = await Promise.all([
    getSettings(),
    prisma.programme.findMany({ orderBy: { code: "asc" } }),
    prisma.student.findUnique({ where: { id } }),
  ]);
  if (!student) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${student.fullName}`}
        description={<span className="font-mono tabular-nums">{student.studentNumber}</span>}
      />
      <Card>
        <CardContent>
          <StudentForm
            studentId={student.id}
            feeDueDays={FEE_DUE_DAYS}
            initial={{
              fullName: student.fullName,
              email: student.email,
              dateOfBirth: toISODate(student.dateOfBirth),
              programmeId: student.programmeId,
              yearOfStudy: student.yearOfStudy,
              status: student.status,
            }}
            programmes={programmes.map((programme) => ({
              id: programme.id,
              code: programme.code,
              name: programme.name,
              durationYears: programme.durationYears,
              annualFeeLabel: formatMoney(programme.annualFee, settings.currency),
            }))}
          />
        </CardContent>
      </Card>
    </>
  );
}
