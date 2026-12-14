import { handleError, jsonError, requireStudent } from "@/lib/api";
import { submitWork } from "@/lib/submit-work";

export async function POST(request: Request, ctx: RouteContext<"/api/assessments/[id]/submissions">) {
  const auth = await requireStudent();
  if (auth.response) return auth.response;

  const { id } = await ctx.params;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "Upload a PDF or DOCX file.", { file: ["Upload a PDF or DOCX file."] });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError(400, "Upload a PDF or DOCX file.", { file: ["Upload a PDF or DOCX file."] });
  }

  try {
    const result = await submitWork(id, auth.student.id, file);
    if ("error" in result) return jsonError(result.status, result.error, result.fieldErrors);
    return Response.json(result.submission, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
