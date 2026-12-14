import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EnrolmentStatusBadge } from "@/components/enrolment-status-badge";
import { PageHeader } from "@/components/page-header";
import { EmptyState, listSwap, RecordCard, recordValue } from "@/components/record";
import { StatusBadge } from "@/components/status-badge";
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
import { UrlFilterSelect } from "@/components/url-filter-select";
import { UrlSearchInput } from "@/components/url-search-input";
import type { EnrolmentStatus } from "@/generated/prisma/enums";
import { listStudentAccounts } from "@/lib/accounts";
import type { StudentAccount } from "@/lib/fees";
import { formatMoney } from "@/lib/format";
import { ENROLMENT_STATUS_LABELS, isEnrolmentStatus } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { buildStudentWhere } from "@/lib/students";
import { cn } from "@/lib/utils";

export default function StudentsPage({ searchParams }: PageProps<"/staff/students">) {
  return (
    <>
      <PageHeader
        title="Students"
        description="Find a student by name or ID, or narrow by programme and status."
        actions={
          <Link href="/staff/students/new" className={buttonVariants()}>
            <PlusIcon />
            New student
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <StudentList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function BalanceBadge({ account }: { account: StudentAccount }) {
  if (account.isOverdue) return <StatusBadge tone="rose">Overdue</StatusBadge>;
  if (account.credit.greaterThan(0)) return <StatusBadge tone="ledger">In credit</StatusBadge>;
  return null;
}

async function StudentList({ searchParams }: Pick<PageProps<"/staff/students">, "searchParams">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const programmeFilter = typeof params.programme === "string" ? params.programme : undefined;
  const statusFilter = isEnrolmentStatus(params.status) ? params.status : undefined;
  const filtered = Boolean(q || programmeFilter || statusFilter);

  const [settings, rows, programmes] = await Promise.all([
    getSettings(),
    listStudentAccounts(buildStudentWhere({ q, programme: programmeFilter, status: statusFilter })),
    prisma.programme.findMany({ select: { code: true, name: true }, orderBy: { code: "asc" } }),
  ]);
  const money = (account: StudentAccount) =>
    formatMoney(account.credit.greaterThan(0) ? account.credit : account.balance, settings.currency);
  const statuses = Object.keys(ENROLMENT_STATUS_LABELS) as EnrolmentStatus[];

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <UrlSearchInput label="Search" placeholder="Name or student ID" value={q} />
          <UrlFilterSelect
            param="programme"
            label="Programme"
            allLabel="All programmes"
            value={programmeFilter}
            options={programmes.map((programme) => ({
              value: programme.code,
              label: `${programme.code} · ${programme.name}`,
            }))}
          />
          <UrlFilterSelect
            param="status"
            label="Status"
            allLabel="All statuses"
            value={statusFilter}
            options={statuses.map((status) => ({ value: status, label: ENROLMENT_STATUS_LABELS[status] }))}
          />
          <p className="text-xs text-muted-foreground sm:ml-auto sm:pb-2">
            {rows.length} {rows.length === 1 ? "student" : "students"}
          </p>
        </div>

        <div key={`${q}|${programmeFilter}|${statusFilter}`} className={listSwap}>
          {rows.length === 0 ? (
            <EmptyState
              action={
                filtered && (
                  <Link href="/staff/students" className={buttonVariants({ variant: "link", size: "sm" })}>
                    Clear filters
                  </Link>
                )
              }
            >
              {filtered ? "No students match this search and these filters." : "No students yet."}
            </EmptyState>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Programme</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ student, account }) => (
                      <TableRow key={student.id}>
                        <TableCell>
                          <Link
                            href={`/staff/students/${student.id}`}
                            className="font-medium hover:underline"
                          >
                            {student.fullName}
                          </Link>
                          <div className={cn("text-xs text-muted-foreground", recordValue)}>
                            {student.studentNumber}
                          </div>
                        </TableCell>
                        <TableCell title={student.programme.name}>{student.programme.code}</TableCell>
                        <TableCell className="tabular-nums">Year {student.yearOfStudy}</TableCell>
                        <TableCell>
                          <EnrolmentStatusBadge status={student.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <BalanceBadge account={account} />
                            <span
                              className={cn(
                                recordValue,
                                account.isOverdue && "text-destructive",
                                account.credit.greaterThan(0) && "text-ledger",
                              )}
                            >
                              {money(account)}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <ul className="space-y-3 md:hidden">
                {rows.map(({ student, account }) => (
                  <RecordCard
                    key={student.id}
                    href={`/staff/students/${student.id}`}
                    title={student.fullName}
                    badge={<EnrolmentStatusBadge status={student.status} />}
                    meta={<span className="font-mono">{student.studentNumber}</span>}
                    rows={[
                      { label: "Programme", value: `${student.programme.code} · Year ${student.yearOfStudy}` },
                      {
                        label: account.credit.greaterThan(0) ? "In credit" : account.isOverdue ? "Balance (overdue)" : "Balance",
                        value: money(account),
                        className: cn(
                          recordValue,
                          account.isOverdue && "font-medium text-destructive",
                          account.credit.greaterThan(0) && "text-ledger",
                        ),
                      },
                    ]}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
