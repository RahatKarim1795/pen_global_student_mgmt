import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStudentAccount } from "@/lib/accounts";
import { formatDate, formatMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";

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
              <dd className="font-mono">{student.studentNumber}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd>{student.email}</dd>
              <dt className="text-muted-foreground">Programme</dt>
              <dd>{student.programme.name}</dd>
              <dt className="text-muted-foreground">Year of study</dt>
              <dd>Year {student.yearOfStudy}</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <EnrolmentStatusBadge status={student.status} />
              </dd>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Fees
              {account.isOverdue && <Badge variant="destructive">Overdue</Badge>}
              {account.credit.greaterThan(0) && <Badge variant="secondary">In credit</Badge>}
            </CardTitle>
            <CardDescription>
              {account.isOverdue
                ? `${money(account.overdueAmount)} is past its due date. Please contact the Registry.`
                : account.credit.greaterThan(0)
                  ? `You have ${money(account.credit)} in credit.`
                  : account.balance.greaterThan(0)
                    ? "Nothing overdue."
                    : "Your fees are fully paid."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="space-y-1">
              {student.fees.map((fee) => (
                <li key={fee.id} className="flex justify-between gap-4">
                  <span>
                    Year {fee.yearOfStudy} fee
                    <span className="text-muted-foreground"> · due {formatDate(fee.dueDate)}</span>
                  </span>
                  <span>{money(fee.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t pt-3">
              <span className="text-muted-foreground">Paid</span>
              <span>{money(account.totalPaid)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>{account.credit.greaterThan(0) ? "Credit" : "Balance"}</span>
              <span>{money(account.credit.greaterThan(0) ? account.credit : account.balance)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
