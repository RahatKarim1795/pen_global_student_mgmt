import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { todayIn } from "@/lib/format";
import { createPayment, paymentDateError, paymentSchema } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export async function POST(request: Request, ctx: RouteContext<"/api/students/[id]/payments">) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, paymentSchema);
  if (response) return response;

  const { id } = await ctx.params;
  try {
    const student = await prisma.student.findUnique({ where: { id }, select: { id: true } });
    if (!student) return jsonError(404, "Student not found.");

    const settings = await getSettings();
    const dateError = paymentDateError(data.paidAt, todayIn(settings.timezone));
    if (dateError) return jsonError(400, "Please check the highlighted fields.", { paidAt: [dateError] });

    const payment = await createPayment(id, data);
    return Response.json({ id: payment.id }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
