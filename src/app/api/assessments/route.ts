import { createAssessment, assessmentSchema } from "@/lib/assessments";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { getSettings } from "@/lib/settings";

export async function POST(request: Request) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, assessmentSchema);
  if (response) return response;

  try {
    const settings = await getSettings();
    const result = await createAssessment(data, settings.timezone);
    if ("fieldErrors" in result) {
      return jsonError(400, "Please check the highlighted fields.", result.fieldErrors);
    }
    return Response.json({ id: result.assessment.id }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
