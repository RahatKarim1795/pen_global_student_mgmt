import { assessmentStatusSchema } from "@/lib/assessments";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, ctx: RouteContext<"/api/assessments/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, assessmentStatusSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const existing = await prisma.assessment.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError(404, "Assessment not found.");
    await prisma.assessment.update({ where: { id }, data: { status: data.status } });
    return Response.json({ id, status: data.status });
  } catch (error) {
    return handleError(error);
  }
}
