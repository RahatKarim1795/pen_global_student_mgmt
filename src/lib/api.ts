import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getSession } from "@/lib/session";

export function jsonError(
  status: number,
  error: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  return Response.json({ error, fieldErrors }, { status });
}

export async function parseJson<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ data: T; response?: never } | { data?: never; response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: jsonError(400, "Request body must be valid JSON.") };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      response: jsonError(400, "Please check the highlighted fields.", z.flattenError(result.error).fieldErrors),
    };
  }
  return { data: result.data };
}

export async function requireStaff(): Promise<Response | null> {
  const session = await getSession();
  return session?.role === "staff" ? null : jsonError(403, "Staff access only.");
}

export async function requireStudent() {
  const session = await getSession();
  if (session?.role !== "student") return { response: jsonError(403, "Student access only.") };
  return { student: session.student };
}

const DUPLICATE_MESSAGES: Record<string, string> = {
  email: "A student with this email already exists.",
  reference: "A payment with this reference already exists.",
  code: "This code is already in use.",
};

export function handleError(error: unknown): Response {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = error.meta?.target;
      const names = Array.isArray(target) ? target.map(String) : typeof target === "string" ? [target] : [];
      const field = Object.keys(DUPLICATE_MESSAGES).find((name) =>
        names.some((item) => item === name || item.includes(name)),
      );
      if (field) return jsonError(409, DUPLICATE_MESSAGES[field], { [field]: [DUPLICATE_MESSAGES[field]] });
      return jsonError(409, "This record already exists.");
    }
    if (error.code === "P2003") return jsonError(409, "This record is linked to other records");
    if (error.code === "P2025") return jsonError(404, "Record not found");
  }
  console.error(error);
  return jsonError(500, "Something went wrong. Please try again.");
}
