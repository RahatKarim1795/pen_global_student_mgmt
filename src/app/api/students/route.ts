import type { NextRequest } from "next/server";
import { listStudentAccounts } from "@/lib/accounts";
import { handleError, jsonError, parseJson, requireStaff } from "@/lib/api";
import { todayIn } from "@/lib/format";
import { isEnrolmentStatus } from "@/lib/labels";
import { getSettings } from "@/lib/settings";
import { buildStudentWhere, checkStudentRules, createStudent, studentSchema } from "@/lib/students";

export async function GET(request: NextRequest) {
  const denied = await requireStaff();
  if (denied) return denied;

  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  try {
    const rows = await listStudentAccounts(
      buildStudentWhere({
        q: params.get("q") ?? undefined,
        programme: params.get("programme") ?? undefined,
        status: isEnrolmentStatus(status) ? status : undefined,
      }),
    );
    return Response.json(
      rows.map(({ student, account }) => ({
        ...student,
        balance: account.balance,
        overdueAmount: account.overdueAmount,
        isOverdue: account.isOverdue,
      })),
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const denied = await requireStaff();
  if (denied) return denied;

  const { data, response } = await parseJson(request, studentSchema);
  if (response) return response;

  try {
    const settings = await getSettings();
    const ruleErrors = await checkStudentRules(data, todayIn(settings.timezone));
    if (ruleErrors) return jsonError(400, "Please check the highlighted fields.", ruleErrors);

    const { student, feeCreated } = await createStudent(data, settings.timezone);
    return Response.json({ id: student.id, studentNumber: student.studentNumber, feeCreated }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
