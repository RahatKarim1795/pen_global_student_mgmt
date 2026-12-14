import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AssessmentStatusButton } from "@/components/assessment-status-button";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import { EmptyState, RecordCard, recordValue } from "@/components/record";
import { AssessmentStatusBadge, SubmissionBadge } from "@/components/result-badges";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { handInState, type HandInState } from "@/lib/submissions";
import { cn } from "@/lib/utils";

export default function AssessmentPage({ params }: PageProps<"/staff/assessments/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <AssessmentDetail params={params} />
    </Suspense>
  );
}

async function AssessmentDetail({ params }: Pick<PageProps<"/staff/assessments/[id]">, "params">) {
  const { id } = await params;
  const [settings, assessment] = await Promise.all([
    getSettings(),
    prisma.assessment.findUnique({
      where: { id },
      include: {
        module: { include: { programme: true } },
        submissions: { include: { student: true } },
      },
    }),
  ]);
  if (!assessment) notFound();

  const cohort = await prisma.student.findMany({
    where: {
      programmeId: assessment.module.programmeId,
      yearOfStudy: assessment.module.yearOfStudy,
    },
    orderBy: { fullName: "asc" },
  });
  const submissionByStudent = new Map(assessment.submissions.map((submission) => [submission.studentId, submission]));
  const cohortIds = new Set(cohort.map((student) => student.id));
  const extras = assessment.submissions
    .filter((submission) => !cohortIds.has(submission.studentId))
    .map((submission) => submission.student);
  const students = [...cohort, ...extras].sort((a, b) => a.fullName.localeCompare(b.fullName, "en"));
  const rows = students.map((student) => {
    const submission = submissionByStudent.get(student.id);
    return { student, submission, state: handInState(submission, assessment.deadline) };
  });

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {assessment.title}
            <AssessmentStatusBadge status={assessment.status} />
          </span>
        }
        description={
          <>
            {assessment.module.code} · {assessment.module.title} · {assessment.module.programme.code} · Year{" "}
            {assessment.module.yearOfStudy}
            <br />
            Deadline{" "}
            <span className={recordValue}>{formatDateTime(assessment.deadline, settings.timezone)}</span>
          </>
        }
        actions={<AssessmentStatusButton id={assessment.id} status={assessment.status} />}
      />

      <Card>
        <CardHeader>
          <CardTitle>Submissions</CardTitle>
          <CardDescription>
            Students on {assessment.module.programme.code} Year {assessment.module.yearOfStudy}, plus anyone who
            already handed work in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <EmptyState>No students are on this module&apos;s programme and year.</EmptyState>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className="text-right">Attempts</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>File</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ student, submission, state }) => (
                      <TableRow key={student.id}>
                        <TableCell>
                          <Link href={`/staff/students/${student.id}`} className="font-medium hover:underline">
                            {student.fullName}
                          </Link>
                          <div className="text-xs text-muted-foreground">
                            <span className={recordValue}>{student.studentNumber}</span>
                            {" · "}
                            <EnrolmentStatusBadge status={student.status} />
                          </div>
                        </TableCell>
                        <TableCell className={recordValue}>
                          {submission ? formatDateTime(submission.submittedAt, settings.timezone) : "—"}
                        </TableCell>
                        <TableCell className={cn("text-right", recordValue)}>
                          {submission?.attemptCount ?? "—"}
                        </TableCell>
                        <TableCell>
                          <HandIn state={state} />
                        </TableCell>
                        <TableCell>
                          {submission ? (
                            <a
                              href={`/api/submissions/${submission.id}/file`}
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                              target="_blank"
                              rel="noopener"
                            >
                              Download
                            </a>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <ul className="space-y-3 md:hidden">
                {rows.map(({ student, submission, state }) => (
                  <RecordCard
                    key={student.id}
                    title={
                      <Link href={`/staff/students/${student.id}`} className="hover:underline">
                        {student.fullName}
                      </Link>
                    }
                    badge={<HandIn state={state} />}
                    meta={
                      <>
                        <span className={recordValue}>{student.studentNumber}</span> ·{" "}
                        <EnrolmentStatusBadge status={student.status} />
                      </>
                    }
                    rows={[
                      {
                        label: "Submitted",
                        value: submission ? formatDateTime(submission.submittedAt, settings.timezone) : "—",
                        className: recordValue,
                      },
                      { label: "Attempts", value: submission?.attemptCount ?? "—", className: recordValue },
                      {
                        label: "File",
                        value: submission ? (
                          <a href={`/api/submissions/${submission.id}/file`} className="underline" target="_blank" rel="noopener">
                            Download
                          </a>
                        ) : (
                          "—"
                        ),
                      },
                    ]}
                  />
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function HandIn({ state }: { state: HandInState }) {
  if (state === "pending") return <span className="text-xs text-muted-foreground">Not yet due</span>;
  return <SubmissionBadge state={state} />;
}
