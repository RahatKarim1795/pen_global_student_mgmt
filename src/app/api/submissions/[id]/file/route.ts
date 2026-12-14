import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getSubmissionsBucket } from "@/lib/supabase";

export async function GET(_request: Request, ctx: RouteContext<"/api/submissions/[id]/file">) {
  const session = await getSession();
  if (!session) return jsonError(403, "Choose a role on the home page first.");

  const { id } = await ctx.params;
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission) return jsonError(404, "Submission not found.");
  if (session.role === "student" && session.student.id !== submission.studentId) {
    return jsonError(403, "You can only download your own work.");
  }

  const signed = await getSubmissionsBucket().createSignedUrl(submission.storageKey, 60, {
    download: submission.fileName,
  });
  if (signed.error || !signed.data?.signedUrl) {
    console.error(signed.error?.message);
    return jsonError(500, "Could not prepare the download. Please try again.");
  }
  return Response.redirect(signed.data.signedUrl);
}
