import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { EmptyState, RecordCard, recordValue } from "@/components/record";
import { AssessmentStatusBadge } from "@/components/result-badges";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export default function AssessmentsPage() {
  return (
    <>
      <PageHeader
        title="Assessments"
        description="Set coursework, open it for submission, and see who has handed work in."
        actions={
          <Link href="/staff/assessments/new" className={buttonVariants()}>
            <PlusIcon />
            New assessment
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <AssessmentList />
      </Suspense>
    </>
  );
}

async function AssessmentList() {
  const [settings, assessments] = await Promise.all([
    getSettings(),
    prisma.assessment.findMany({
      include: { module: { include: { programme: { select: { code: true } } } } },
      orderBy: { deadline: "asc" },
    }),
  ]);

  return (
    <Card>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {assessments.length} {assessments.length === 1 ? "assessment" : "assessments"}
        </p>
        {assessments.length === 0 ? (
          <EmptyState>No assessments yet.</EmptyState>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assessment</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assessments.map((assessment) => (
                    <TableRow key={assessment.id}>
                      <TableCell>
                        <Link href={`/staff/assessments/${assessment.id}`} className="font-medium hover:underline">
                          {assessment.title}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {assessment.module.code} · {assessment.module.title}
                        </div>
                      </TableCell>
                      <TableCell>
                        {assessment.module.programme.code} · Year {assessment.module.yearOfStudy}
                      </TableCell>
                      <TableCell className={recordValue}>
                        {formatDateTime(assessment.deadline, settings.timezone)}
                      </TableCell>
                      <TableCell>
                        <AssessmentStatusBadge status={assessment.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-3 md:hidden">
              {assessments.map((assessment) => (
                <RecordCard
                  key={assessment.id}
                  href={`/staff/assessments/${assessment.id}`}
                  title={assessment.title}
                  badge={<AssessmentStatusBadge status={assessment.status} />}
                  meta={`${assessment.module.code} · ${assessment.module.programme.code} · Year ${assessment.module.yearOfStudy}`}
                  rows={[
                    {
                      label: "Deadline",
                      value: formatDateTime(assessment.deadline, settings.timezone),
                      className: recordValue,
                    },
                  ]}
                />
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
