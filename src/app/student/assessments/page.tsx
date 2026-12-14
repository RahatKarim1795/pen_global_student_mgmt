import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { recordValue } from "@/components/record";
import { AssessmentStatusBadge, SubmissionBadge } from "@/components/result-badges";
import { SubmissionUpload } from "@/components/submission-upload";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ENROLMENT_STATUS_LABELS } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { handInState, type HandInState } from "@/lib/submissions";
import { cn } from "@/lib/utils";

export default function StudentAssessmentsPage({
  searchParams,
}: PageProps<"/student/assessments">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <StudentAssessments searchParams={searchParams} />
    </Suspense>
  );
}

async function StudentAssessments({
  searchParams,
}: Pick<PageProps<"/student/assessments">, "searchParams">) {
  const session = await getSession();
  if (session?.role !== "student") redirect("/");

  const [{ submitted }, student, settings] = await Promise.all([
    searchParams,
    prisma.student.findUniqueOrThrow({ where: { id: session.student.id }, include: { programme: true } }),
    getSettings(),
  ]);
  const highlighted = typeof submitted === "string" ? submitted : undefined;
  const enrolled = student.status === "ENROLLED";

  const assessments = await prisma.assessment.findMany({
    where: {
      status: { not: "DRAFT" },
      module: { programmeId: student.programmeId, yearOfStudy: student.yearOfStudy },
    },
    include: { module: true, submissions: { where: { studentId: student.id } } },
    orderBy: { deadline: "asc" },
  });
  const firstToSubmit = assessments.find(
    (assessment) => assessment.status === "OPEN" && assessment.submissions.length === 0,
  );

  return (
    <>
      <PageHeader
        title="Assessments"
        description={
          enrolled
            ? `Work for ${student.programme.name}, Year ${student.yearOfStudy}. Hand in a PDF or DOCX up to 10 MB. A late file is accepted and marked Late.`
            : `Your status is ${ENROLMENT_STATUS_LABELS[student.status]}, so you cannot hand in work. Contact Registry if this is wrong.`
        }
      />
      {assessments.length === 0 ? (
        <Card>
          <CardContent>
            <p className="py-10 text-center text-sm text-muted-foreground">
              No assessments have been set for your programme and year.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {assessments.map((assessment) => {
            const submission = assessment.submissions[0];
            const state = handInState(submission, assessment.deadline);
            const open = assessment.status === "OPEN";
            return (
              <Card key={assessment.id}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {assessment.title}
                    <AssessmentStatusBadge status={assessment.status} />
                    <span className={cn(highlighted === assessment.id && "animate-in fade-in duration-150 motion-reduce:animate-none")}>
                      <HandIn state={state} />
                    </span>
                  </CardTitle>
                  <CardDescription>
                    {assessment.module.code} · {assessment.module.title}
                    <br />
                    Deadline{" "}
                    <span className={recordValue}>{formatDateTime(assessment.deadline, settings.timezone)}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submission ? (
                    <div className="flex flex-col items-start gap-2 text-sm">
                      <p>
                        Submitted{" "}
                        <span className={recordValue}>
                          {formatDateTime(submission.submittedAt, settings.timezone)}
                        </span>
                        {" · "}
                        <span className={recordValue}>{submission.attemptCount}</span>{" "}
                        {submission.attemptCount === 1 ? "attempt" : "attempts"}
                      </p>
                      <p className="font-mono text-sm break-all">{submission.fileName}</p>
                      <a
                        href={`/api/submissions/${submission.id}/file`}
                        className={buttonVariants({ variant: "outline" })}
                        target="_blank"
                        rel="noopener"
                      >
                        Download
                      </a>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {open ? "Nothing handed in yet." : "No work was handed in. This assessment is closed."}
                    </p>
                  )}
                  {open && enrolled && (
                    <SubmissionUpload
                      assessmentId={assessment.id}
                      replacing={Boolean(submission)}
                      primary={assessment.id === firstToSubmit?.id}
                    />
                  )}
                  {open && !enrolled && (
                    <p className="text-sm text-muted-foreground">
                      You can hand in work once your status is Enrolled.
                    </p>
                  )}
                  {!open && submission && (
                    <p className="text-sm text-muted-foreground">
                      This assessment is closed, so the file cannot be replaced.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

function HandIn({ state }: { state: HandInState }) {
  if (state === "pending") return <span className="text-xs text-muted-foreground">Not yet due</span>;
  return <SubmissionBadge state={state} />;
}
