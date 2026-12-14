import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import { recordValue } from "@/components/record";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStudentAccount } from "@/lib/accounts";
import { formatDate, formatMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export default function StudentHomePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <StudentOverview />
    </Suspense>
  );
}

async function StudentOverview() {
  const session = await getSession();
  if (session?.role !== "student") redirect("/");

  const studentId = session.student.id;
  const [student, account, settings] = await Promise.all([
    prisma.student.findUniqueOrThrow({
      where: { id: studentId },
      include: { programme: true, fees: { orderBy: { yearOfStudy: "asc" } } },
    }),
    getStudentAccount(studentId),
    getSettings(),
  ]);
  const money = (amount: { toString(): string }) => formatMoney(amount, settings.currency);
  const inCredit = account.credit.greaterThan(0);
  const fullyPaid = !inCredit && !account.balance.greaterThan(0);

  return (
    <>
      <PageHeader
        title={`Welcome, ${student.fullName.split(" ")[0]}`}
        description={`${student.programme.name} · Year ${student.yearOfStudy}`}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your record</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Student ID</dt>
              <dd className={recordValue}>{student.studentNumber}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="break-all">{student.email}</dd>
              <dt className="text-muted-foreground">Programme</dt>
              <dd>{student.programme.name}</dd>
              <dt className="text-muted-foreground">Year of study</dt>
              <dd className="tabular-nums">Year {student.yearOfStudy}</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <EnrolmentStatusBadge status={student.status} />
              </dd>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              {inCredit ? "In credit" : "Balance"}
              {account.isOverdue && <StatusBadge tone="rose">Overdue</StatusBadge>}
              {inCredit && <StatusBadge tone="ledger">In credit</StatusBadge>}
              {fullyPaid && <StatusBadge tone="ledger">Fully paid</StatusBadge>}
            </CardDescription>
            <CardTitle
              className={cn(
                "text-2xl font-semibold",
                recordValue,
                account.isOverdue && "text-destructive",
                inCredit && "text-ledger",
              )}
            >
              {money(inCredit ? account.credit : account.balance)}
            </CardTitle>
            <p className="max-w-[65ch] text-sm text-muted-foreground">
              {account.isOverdue
                ? `${money(account.overdueAmount)} of this is past its due date. Please contact the Registry to arrange payment.`
                : inCredit
                  ? "You have paid more than you have been charged. The credit will count towards your next fee."
                  : fullyPaid
                    ? "Your fees are fully paid."
                    : "Nothing is overdue. The remaining amount is due on the dates below."}
            </p>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="space-y-1.5">
              {student.fees.map((fee) => (
                <li key={fee.id} className="flex items-baseline justify-between gap-4">
                  <span>
                    Year {fee.yearOfStudy} fee
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · due <span className={recordValue}>{formatDate(fee.dueDate)}</span>
                    </span>
                  </span>
                  <span className={recordValue}>{money(fee.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between gap-4 border-t pt-3">
              <span className="text-muted-foreground">Paid so far</span>
              <span className={recordValue}>{money(account.totalPaid)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
