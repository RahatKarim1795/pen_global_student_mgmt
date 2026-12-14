import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getSession } from "@/lib/session";

const nav = [
  { href: "/student", label: "Overview" },
  { href: "/student/assessments", label: "Assessments" },
  { href: "/student/results", label: "Results" },
];

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return (
    <>
      <AppHeader
        roleLabel="Student"
        nav={nav}
        identity={
          <Suspense fallback={null}>
            <StudentIdentity />
          </Suspense>
        }
      />
      {children}
    </>
  );
}

async function StudentIdentity() {
  const session = await getSession();
  if (session?.role !== "student") return null;
  return (
    <span className="hidden text-sm text-muted-foreground sm:inline">
      {session.student.fullName} ·{" "}
      <span className="font-mono tabular-nums">{session.student.studentNumber}</span>
    </span>
  );
}
