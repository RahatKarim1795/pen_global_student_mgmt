import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { todayIn } from "@/lib/format";
import { deletePayment, paymentDateError, paymentSchema, updatePayment } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export async function PATCH(request: Request, ctx: RouteContext<"/api/payments/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, paymentSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const existing = await prisma.payment.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError(404, "Payment not found.");

    const settings = await getSettings();
    const dateError = paymentDateError(data.paidAt, todayIn(settings.timezone));
    if (dateError) return jsonError(400, "Please check the highlighted fields.", { paidAt: [dateError] });

    await updatePayment(id, data);
    return Response.json({ id });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/payments/[id]">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { id } = await ctx.params;
  try {
    const existing = await prisma.payment.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError(404, "Payment not found.");
    await deletePayment(id);
    return Response.json({ id });
  } catch (error) {
    return handleError(error);
  }
}
