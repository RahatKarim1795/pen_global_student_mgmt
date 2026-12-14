import { cookies } from "next/headers";
import { z } from "zod";
import { handleError, jsonError, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { ROLE_COOKIE, STUDENT_COOKIE } from "@/lib/session-cookies";

const schema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("staff") }),
  z.object({ role: z.literal("student"), studentId: z.string().min(1, "Choose a student") }),
]);

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7,
} as const;

export async function POST(request: Request) {
  const { data, response } = await parseJson(request, schema);
  if (response) return response;

  try {
    const store = await cookies();

    if (data.role === "student") {
      const student = await prisma.student.findUnique({
        where: { id: data.studentId },
        select: { id: true },
      });
      if (!student) return jsonError(404, "Student not found");
      store.set(STUDENT_COOKIE, student.id, cookieOptions);
    } else {
      store.delete(STUDENT_COOKIE);
    }

    store.set(ROLE_COOKIE, data.role, cookieOptions);
    return Response.json({ redirectTo: data.role === "staff" ? "/staff" : "/student" });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE() {
  const store = await cookies();
  store.delete(ROLE_COOKIE);
  store.delete(STUDENT_COOKIE);
  return new Response(null, { status: 204 });
}
