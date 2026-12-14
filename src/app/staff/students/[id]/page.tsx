import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import {
  DeletePaymentButton,
  EditFeeButton,
  EditPaymentButton,
  RecordPaymentButton,
} from "@/components/payment-dialogs";
import { EmptyState, RecordCard, recordValue } from "@/components/record";
import {
  ClassificationBadge,
  ResultStatusBadge,
  SubmissionBadge,
} from "@/components/result-badges";
import { StatusBadge } from "@/components/status-badge";
import { StudentStatusForm } from "@/components/student-status-form";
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
import { computeAccount } from "@/lib/fees";
import { formatDate, formatDateTime, formatMoney, toISODate, todayIn } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { handInState } from "@/lib/submissions";
import { cn } from "@/lib/utils";

export default function StudentFilePage({ params, searchParams }: PageProps<"/staff/students/[id]">) {
  return (
    <Suspense fallback={<StudentFileSkeleton />}>
      <StudentFile params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StudentFile({
  params,
  searchParams,
}: Pick<PageProps<"/staff/students/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const highlightedPayment = typeof query.payment === "string" ? query.payment : undefined;
  const [settings, student] = await Promise.all([
    getSettings(),
    prisma.student.findUnique({
      where: { id },
      include: {
        programme: true,
        fees: { orderBy: { yearOfStudy: "asc" } },
        payments: { orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }] },
        submissions: true,
        grades: { include: { assessment: { include: { module: true } } } },
      },
    }),
  ]);
  if (!student) notFound();

  const assessments = await prisma.assessment.findMany({
    where: {
      status: { not: "DRAFT" },
      OR: [
        { module: { programmeId: student.programmeId, yearOfStudy: student.yearOfStudy } },
        { submissions: { some: { studentId: id } } },
      ],
    },
    include: { module: true },
    orderBy: { deadline: "asc" },
  });

  const today = todayIn(settings.timezone);
  const account = computeAccount(student.fees, student.payments, today);
  const money = (amount: { toString(): string }) => formatMoney(amount, settings.currency);
  const inCredit = account.credit.greaterThan(0);
  const submissionByAssessment = new Map(student.submissions.map((s) => [s.assessmentId, s]));
  const submissionRows = assessments.map((assessment) => {
    const submission = submissionByAssessment.get(assessment.id);
    return { assessment, submission, state: handInState(submission, assessment.deadline) };
  });
  const grades = [...student.grades].sort(
    (a, b) => a.assessment.deadline.getTime() - b.assessment.deadline.getTime(),
  );

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {student.fullName}
            <EnrolmentStatusBadge status={student.status} />
          </span>
        }
        description={
          <>
            <span className={recordValue}>{student.studentNumber}</span> · {student.programme.name}{" "}
            · Year {student.yearOfStudy}
          </>
        }
        actions={
          <Link href={`/staff/students/${student.id}/edit`} className={buttonVariants({ variant: "outline" })}>
            <PencilIcon />
            Edit details
          </Link>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-[1fr_auto]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Student ID</dt>
              <dd className={recordValue}>{student.studentNumber}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="wrap-anywhere">
                {student.email.split("@")[0]}@<wbr />
                {student.email.split("@")[1]}
              </dd>
              <dt className="text-muted-foreground">Date of birth</dt>
              <dd className={recordValue}>{formatDate(student.dateOfBirth)}</dd>
              <dt className="text-muted-foreground">Programme</dt>
              <dd>
                {student.programme.name} <span className="text-muted-foreground">({student.programme.code})</span>
              </dd>
              <dt className="text-muted-foreground">Year of study</dt>
              <dd className="tabular-nums">
                Year {student.yearOfStudy} of {student.programme.durationYears}
              </dd>
              <dt className="text-muted-foreground">Record created</dt>
              <dd className={recordValue}>{formatDate(student.createdAt)}</dd>
            </dl>
            <StudentStatusForm key={student.status} studentId={student.id} current={student.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Fees and payments
              {account.isOverdue && <StatusBadge tone="rose">Overdue</StatusBadge>}
              {inCredit && <StatusBadge tone="ledger">In credit</StatusBadge>}
              {!inCredit && !account.balance.greaterThan(0) && (
                <StatusBadge tone="ledger">Fully paid</StatusBadge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid grid-cols-2 gap-4 rounded-lg bg-muted p-4 text-sm md:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">Charged</dt>
                <dd className={cn("text-base", recordValue)}>{money(account.totalCharged)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Paid</dt>
                <dd className={cn("text-base", recordValue)}>{money(account.totalPaid)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{inCredit ? "In credit" : "Outstanding"}</dt>
                <dd className={cn("text-base font-medium", recordValue, inCredit && "text-ledger")}>
                  {money(inCredit ? account.credit : account.balance)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Overdue</dt>
                <dd
                  className={cn(
                    "text-base font-medium",
                    recordValue,
                    account.isOverdue && "text-destructive",
                  )}
                >
                  {money(account.overdueAmount)}
                </dd>
              </div>
            </dl>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">Fees</h3>
              {student.fees.length === 0 ? (
                <EmptyState>No fees charged. A fee is charged when the student is Enrolled.</EmptyState>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {student.fees.map((fee) => (
                    <li key={fee.id} className="rounded-lg border p-3 text-sm">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-medium">Year {fee.yearOfStudy}</span>
                        <span className={recordValue}>{money(fee.amount)}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Due <span className={recordValue}>{formatDate(fee.dueDate)}</span>
                      </div>
                      {fee.adjustmentNote && (
                        <p className="mt-1 text-xs text-muted-foreground">Adjusted: {fee.adjustmentNote}</p>
                      )}
                      <EditFeeButton
                        fee={{
                          id: fee.id,
                          yearOfStudy: fee.yearOfStudy,
                          amount: fee.amount.toString(),
                          adjustmentNote: fee.adjustmentNote ?? "",
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-medium">Payments</h3>
                <RecordPaymentButton studentId={student.id} today={today} currency={settings.currency} />
              </div>
              {student.payments.length === 0 ? (
                <EmptyState>No payments recorded.</EmptyState>
              ) : (
                <>
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Reference</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {student.payments.map((payment) => (
                          <TableRow
                            key={payment.id}
                            className={payment.id === highlightedPayment ? "row-fresh" : undefined}
                          >
                            <TableCell className={recordValue}>{formatDate(payment.paidAt)}</TableCell>
                            <TableCell className={recordValue}>{payment.reference}</TableCell>
                            <TableCell className={cn("text-right", recordValue)}>{money(payment.amount)}</TableCell>
                            <TableCell>
                              <div className="flex justify-end gap-2">
                                <PaymentActions
                                  studentId={student.id}
                                  today={today}
                                  currency={settings.currency}
                                  payment={payment}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <ul className="space-y-3 md:hidden">
                    {student.payments.map((payment) => (
                      <RecordCard
                        key={payment.id}
                        className={payment.id === highlightedPayment ? "row-fresh" : undefined}
                        title={<span className={recordValue}>{money(payment.amount)}</span>}
                        rows={[
                          { label: "Date", value: formatDate(payment.paidAt), className: recordValue },
                          { label: "Reference", value: payment.reference, className: recordValue },
                        ]}
                        actions={
                          <PaymentActions
                            studentId={student.id}
                            today={today}
                            currency={settings.currency}
                            payment={payment}
                          />
                        }
                      />
                    ))}
                  </ul>
                </>
              )}
            </section>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submissions</CardTitle>
            <CardDescription>
              Assessments for {student.programme.code} Year {student.yearOfStudy}, plus any earlier work
              this student handed in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submissionRows.length === 0 ? (
              <EmptyState>No assessments have been set for this student yet.</EmptyState>
            ) : (
              <>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Assessment</TableHead>
                        <TableHead>Deadline</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="text-right">Attempts</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {submissionRows.map(({ assessment, submission, state }) => (
                        <TableRow key={assessment.id}>
                          <TableCell>
                            <div className="font-medium">{assessment.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {assessment.module.code} · {assessment.module.title}
                            </div>
                          </TableCell>
                          <TableCell className={recordValue}>
                            {formatDateTime(assessment.deadline, settings.timezone)}
                          </TableCell>
                          <TableCell>
                            {submission ? (
                              <div className="flex flex-col items-start gap-1">
                                <span className={recordValue}>
                                  {formatDateTime(submission.submittedAt, settings.timezone)}
                                </span>
                                <a
                                  href={`/api/submissions/${submission.id}/file`}
                                  className={buttonVariants({ variant: "outline", size: "sm" })}
                                  target="_blank"
                                  rel="noopener"
                                >
                                  Download
                                </a>
                              </div>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className={cn("text-right", recordValue)}>
                            {submission?.attemptCount ?? "—"}
                          </TableCell>
                          <TableCell>
                            {state === "pending" ? (
                              <span className="text-xs text-muted-foreground">Not yet due</span>
                            ) : (
                              <SubmissionBadge state={state} />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ul className="space-y-3 md:hidden">
                  {submissionRows.map(({ assessment, submission, state }) => (
                    <RecordCard
                      key={assessment.id}
                      title={assessment.title}
                      badge={
                        state === "pending" ? (
                          <span className="text-xs text-muted-foreground">Not yet due</span>
                        ) : (
                          <SubmissionBadge state={state} />
                        )
                      }
                      meta={`${assessment.module.code} · ${assessment.module.title}`}
                      rows={[
                        {
                          label: "Deadline",
                          value: formatDateTime(assessment.deadline, settings.timezone),
                          className: recordValue,
                        },
                        {
                          label: "Submitted",
                          value: submission ? (
                            <span className="inline-flex flex-col items-end gap-1">
                              <span className={recordValue}>
                                {formatDateTime(submission.submittedAt, settings.timezone)}
                              </span>
                              <a
                                href={`/api/submissions/${submission.id}/file`}
                                className="underline"
                                target="_blank"
                                rel="noopener"
                              >
                                Download
                              </a>
                            </span>
                          ) : (
                            "—"
                          ),
                          className: recordValue,
                        },
                        { label: "Attempts", value: submission?.attemptCount ?? "—", className: recordValue },
                      ]}
                    />
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Grades</CardTitle>
            <CardDescription>Students only see grades marked Published.</CardDescription>
          </CardHeader>
          <CardContent>
            {grades.length === 0 ? (
              <EmptyState>No grades entered yet.</EmptyState>
            ) : (
              <>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Assessment</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                        <TableHead>Classification</TableHead>
                        <TableHead>Result</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {grades.map((grade) => (
                        <TableRow key={grade.id}>
                          <TableCell>
                            <div className="font-medium">{grade.assessment.title}</div>
                            <div className="text-xs text-muted-foreground">
                              <Link href={`/staff/assessments/${grade.assessmentId}`} className="underline">
                                Marksheet
                              </Link>
                              {" · "}
                              {grade.assessment.module.code}
                              {!submissionByAssessment.has(grade.assessmentId) && (
                                <span className="text-destructive"> · No submission</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className={cn("text-right", recordValue)}>{grade.score}</TableCell>
                          <TableCell>
                            <ClassificationBadge score={grade.score} />
                          </TableCell>
                          <TableCell>
                            <ResultStatusBadge status={grade.status} />
                            {grade.withheldReason && (
                              <div className="mt-1 max-w-xs text-xs whitespace-normal text-muted-foreground">
                                {grade.withheldReason}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ul className="space-y-3 md:hidden">
                  {grades.map((grade) => (
                    <RecordCard
                      key={grade.id}
                      title={grade.assessment.title}
                      badge={<ResultStatusBadge status={grade.status} />}
                      meta={
                        <>
                          <Link href={`/staff/assessments/${grade.assessmentId}`} className="underline">
                            Marksheet
                          </Link>
                          {" · "}
                          {grade.assessment.module.code}
                          {!submissionByAssessment.has(grade.assessmentId) && (
                            <span className="text-destructive"> · No submission</span>
                          )}
                        </>
                      }
                      rows={[
                        { label: "Score", value: grade.score, className: recordValue },
                        { label: "Classification", value: <ClassificationBadge score={grade.score} /> },
                        ...(grade.withheldReason
                          ? [{ label: "Withheld because", value: grade.withheldReason, className: "whitespace-normal" }]
                          : []),
                      ]}
                    />
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function PaymentActions({
  studentId,
  today,
  currency,
  payment,
}: {
  studentId: string;
  today: string;
  currency: string;
  payment: { id: string; amount: { toString(): string }; paidAt: Date; reference: string };
}) {
  return (
    <>
      <EditPaymentButton
        studentId={studentId}
        today={today}
        currency={currency}
        payment={{
          id: payment.id,
          amount: payment.amount.toString(),
          paidAt: toISODate(payment.paidAt),
          reference: payment.reference,
        }}
      />
      <DeletePaymentButton id={payment.id} reference={payment.reference} />
    </>
  );
}

function StudentFileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-14 w-72 animate-pulse rounded-xl bg-muted" />
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
