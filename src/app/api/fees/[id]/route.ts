import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { feeSchema, updateFee } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, ctx: RouteContext<"/api/fees/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, feeSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const existing = await prisma.studentFee.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError(404, "Fee not found.");
    await updateFee(id, data);
    return Response.json({ id });
  } catch (error) {
    return handleError(error);
  }
}
