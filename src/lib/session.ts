import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ROLE_COOKIE, STUDENT_COOKIE } from "@/lib/session-cookies";

export type Session =
  | { role: "staff" }
  | { role: "student"; student: { id: string; fullName: string; studentNumber: string } };

// Role toggle, not authentication: the cookie decides which view is shown.
// A student session only ever exposes data for the student in the cookie.
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const role = store.get(ROLE_COOKIE)?.value;

  if (role === "staff") return { role: "staff" };

  if (role === "student") {
    const id = store.get(STUDENT_COOKIE)?.value;
    if (!id) return null;
    const student = await prisma.student.findUnique({
      where: { id },
      select: { id: true, fullName: true, studentNumber: true },
    });
    return student ? { role: "student", student } : null;
  }

  return null;
}
