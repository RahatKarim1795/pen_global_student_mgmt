import { gradeRequestSchema, publishGrade, saveGrade, withholdGrade } from "@/lib/grade-records";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";

export async function POST(request: Request, ctx: RouteContext<"/api/assessments/[id]/grades">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, gradeRequestSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const result =
      data.action === "save"
        ? await saveGrade(id, data.studentId, data.score)
        : data.action === "publish"
          ? await publishGrade(id, data.studentId)
          : await withholdGrade(id, data.studentId, data.withheldReason);

    if ("error" in result) return jsonError(result.status, result.error);
    return Response.json({
      id: result.grade.id,
      score: result.grade.score,
      status: result.grade.status,
      republish: result.republish,
    });
  } catch (error) {
    return handleError(error);
  }
}
