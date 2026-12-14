import { getStudentAccount } from "@/lib/accounts";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { todayIn } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { checkStudentRules, studentSchema, updateStudent } from "@/lib/students";

const updateSchema = studentSchema.partial();

export async function GET(_request: Request, ctx: RouteContext<"/api/students/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { id } = await ctx.params;
  try {
    const student = await prisma.student.findUnique({ where: { id }, include: { programme: true } });
    if (!student) return jsonError(404, "Student not found.");
    return Response.json({ ...student, account: await getStudentAccount(id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/students/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, updateSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) return jsonError(404, "Student not found.");

    const settings = await getSettings();
    const ruleErrors = await checkStudentRules(
      {
        programmeId: data.programmeId ?? existing.programmeId,
        yearOfStudy: data.yearOfStudy ?? existing.yearOfStudy,
        dateOfBirth: data.dateOfBirth,
      },
      todayIn(settings.timezone),
    );
    if (ruleErrors) return jsonError(400, "Please check the highlighted fields.", ruleErrors);

    const { student, feeCreated } = await updateStudent(id, data, settings.timezone);
    return Response.json({ id: student.id, status: student.status, feeCreated });
  } catch (error) {
    return handleError(error);
  }
}
