"use client";

import { Building2Icon, UserRoundIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StudentOption = { id: string; fullName: string; studentNumber: string; statusLabel: string };
type Choice = { role: "staff" } | { role: "student"; studentId: string };

export function RolePicker({ students }: { students: StudentOption[] }) {
  const router = useRouter();
  const [studentId, setStudentId] = useState<string | null>(null);
  const [pendingRole, setPendingRole] = useState<Choice["role"] | null>(null);
  const [pending, startTransition] = useTransition();
  const items = students.map((student) => ({
    value: student.id,
    label: `${student.fullName} · ${student.studentNumber}`,
  }));

  function choose(body: Choice) {
    setPendingRole(body.role);
    startTransition(async () => {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error ?? "Could not switch role. Please try again.");
        return;
      }
      router.push(json.redirectTo);
    });
  }

  const staffPending = pending && pendingRole === "staff";
  const studentPending = pending && pendingRole === "student";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2Icon className="size-4" />
            Registry staff
          </CardTitle>
          <CardDescription>
            Enrol students, track fees and payments, run assessments and publish results.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-auto">
          <Button
            className="w-full"
            disabled={pending}
            aria-busy={staffPending}
            onClick={() => choose({ role: "staff" })}
          >
            {staffPending && <Spinner />}
            Continue as staff
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRoundIcon className="size-4" />
            Student
          </CardTitle>
          <CardDescription>
            See your fee balance, submit coursework and read published results.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-3">
          <Label htmlFor="student-picker">View as</Label>
          <Select items={items} value={studentId} onValueChange={setStudentId}>
            <SelectTrigger id="student-picker" className="w-full">
              <SelectValue placeholder="Choose a student" />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  <span>{student.fullName}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {student.studentNumber}
                  </span>
                  <span className="text-xs text-muted-foreground">{student.statusLabel}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="w-full"
            disabled={!studentId || pending}
            aria-busy={studentPending}
            onClick={() => studentId && choose({ role: "student", studentId })}
          >
            {studentPending && <Spinner />}
            Continue as student
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
