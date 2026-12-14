import Link from "next/link";
import { Suspense } from "react";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UrlFilterSelect } from "@/components/url-filter-select";
import { Prisma } from "@/generated/prisma/client";
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { listStudentAccounts } from "@/lib/accounts";
import { formatMoney } from "@/lib/format";
import { ENROLMENT_STATUS_LABELS, isEnrolmentStatus } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export default function StaffDashboardPage({ searchParams }: PageProps<"/staff">) {
  return (
    <>
      <PageHeader
        title="Registry dashboard"
        description="Enrolment overview and students with overdue fees."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/staff">, "searchParams">) {
  const params = await searchParams;
  const programmeFilter = typeof params.programme === "string" ? params.programme : undefined;
  const statusFilter = isEnrolmentStatus(params.status) ? params.status : undefined;

  const [settings, accounts, programmes] = await Promise.all([
    getSettings(),
    listStudentAccounts(),
    prisma.programme.findMany({ select: { code: true, name: true }, orderBy: { code: "asc" } }),
  ]);
  const money = (amount: Prisma.Decimal) => formatMoney(amount, settings.currency);

  const statuses = Object.keys(ENROLMENT_STATUS_LABELS) as EnrolmentStatus[];
  const withBalance = accounts.filter(({ account }) => account.balance.greaterThan(0));
  const totalOutstanding = withBalance.reduce(
    (total, { account }) => total.plus(account.balance),
    new Prisma.Decimal(0),
  );
  const overdue = accounts.filter(({ account }) => account.isOverdue);
  const totalOverdue = overdue.reduce(
    (total, { account }) => total.plus(account.overdueAmount),
    new Prisma.Decimal(0),
  );
  const rows = overdue
    .filter(({ student }) => !programmeFilter || student.programme.code === programmeFilter)
    .filter(({ student }) => !statusFilter || student.status === statusFilter)
    .sort((a, b) => b.account.overdueAmount.comparedTo(a.account.overdueAmount));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Students</CardDescription>
            <CardTitle className="text-2xl">{accounts.length}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {statuses.map((status) => (
              <span key={status} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <EnrolmentStatusBadge status={status} />
                {accounts.filter(({ student }) => student.status === status).length}
              </span>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Outstanding balance</CardDescription>
            <CardTitle className="text-2xl">{money(totalOutstanding)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Owed by {withBalance.length} of {accounts.length} students, including fees not yet due.
          </CardContent>
        </Card>
        <Card className={overdue.length ? "ring-destructive/40" : undefined}>
          <CardHeader>
            <CardDescription>Overdue</CardDescription>
            <CardTitle className={overdue.length ? "text-2xl text-destructive" : "text-2xl"}>
              {money(totalOverdue)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overdue.length} {overdue.length === 1 ? "student has" : "students have"} fees past
            their due date.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Overdue fees</CardTitle>
          <CardDescription>
            Fees past their due date that haven&apos;t been covered by payments. Deferred and
            withdrawn students still owe what was charged.
          </CardDescription>
          <CardAction className="flex flex-wrap gap-2">
            <UrlFilterSelect
              param="programme"
              label="Filter by programme"
              allLabel="All programmes"
              value={programmeFilter}
              options={programmes.map((programme) => ({ value: programme.code, label: programme.code }))}
            />
            <UrlFilterSelect
              param="status"
              label="Filter by status"
              allLabel="All statuses"
              value={statusFilter}
              options={statuses.map((status) => ({ value: status, label: ENROLMENT_STATUS_LABELS[status] }))}
            />
          </CardAction>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {overdue.length === 0
                ? "No students have overdue fees."
                : "No overdue students match these filters."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Programme</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Overdue</TableHead>
                  <TableHead className="text-right">Total balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ student, account }) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <Link href={`/staff/students/${student.id}`} className="font-medium hover:underline">
                        {student.fullName}
                      </Link>
                      <div className="text-xs text-muted-foreground">{student.studentNumber}</div>
                    </TableCell>
                    <TableCell title={student.programme.name}>{student.programme.code}</TableCell>
                    <TableCell>Year {student.yearOfStudy}</TableCell>
                    <TableCell>
                      <EnrolmentStatusBadge status={student.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium text-destructive">
                      {money(account.overdueAmount)}
                    </TableCell>
                    <TableCell className="text-right">{money(account.balance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
