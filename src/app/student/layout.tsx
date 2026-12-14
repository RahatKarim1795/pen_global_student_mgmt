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
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </>
  );
}

async function StudentIdentity() {
  const session = await getSession();
  if (session?.role !== "student") return null;
  return (
    <span className="hidden text-sm text-muted-foreground sm:inline">
      {session.student.fullName} · {session.student.studentNumber}
    </span>
  );
}
