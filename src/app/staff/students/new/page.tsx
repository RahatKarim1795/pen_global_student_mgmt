import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { StudentForm } from "@/components/student-form";
import { Card, CardContent } from "@/components/ui/card";
import { FEE_DUE_DAYS } from "@/lib/fees";
import { formatMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export default function NewStudentPage() {
  return (
    <>
      <PageHeader
        title="New student"
        description="A student ID is generated when you save."
      />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-muted" />}>
        <NewStudentForm />
      </Suspense>
    </>
  );
}

async function NewStudentForm() {
  const [settings, programmes] = await Promise.all([
    getSettings(),
    prisma.programme.findMany({ orderBy: { code: "asc" } }),
  ]);

  return (
    <Card>
      <CardContent>
        <StudentForm
          feeDueDays={FEE_DUE_DAYS}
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
  );
}
