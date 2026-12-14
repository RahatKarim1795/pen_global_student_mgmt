import "server-only";
import { EnrolmentStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { ALLOWED_FILE_TYPES, checkSubmissionFile, isLate } from "@/lib/submissions";
import { getSubmissionsBucket } from "@/lib/supabase";

type SubmitFailure = { status: number; error: string; fieldErrors?: Record<string, string[]> };

function displayName(name: string, extension: string): string {
  const base = name.split(/[/\\]/).pop()?.replace(/[^\w. -]/g, "").trim() ?? "";
  const trimmed = base.slice(0, 120);
  return trimmed.toLowerCase().endsWith(extension) ? trimmed : `submission${extension}`;
}

// One file per student per assessment. A new upload replaces the stored file,
// increments the attempt count, and recalculates the late flag.
export async function submitWork(
  assessmentId: string,
  studentId: string,
  file: File,
): Promise<{ submission: { id: string; isLate: boolean; attemptCount: number; fileName: string } } | SubmitFailure> {
  const fileError = checkSubmissionFile(file);
  if (fileError) return { status: 400, error: fileError, fieldErrors: { file: [fileError] } };

  const [assessment, student] = await Promise.all([
    prisma.assessment.findUnique({ where: { id: assessmentId }, include: { module: true } }),
    prisma.student.findUnique({ where: { id: studentId } }),
  ]);
  if (!assessment) return { status: 404, error: "Assessment not found." };
  if (!student) return { status: 404, error: "Student not found." };
  if (assessment.status !== "OPEN") {
    return { status: 409, error: "This assessment is not open for submissions." };
  }
  if (student.status !== EnrolmentStatus.ENROLLED) {
    return { status: 409, error: "Only enrolled students can submit work." };
  }
  if (
    assessment.module.programmeId !== student.programmeId ||
    assessment.module.yearOfStudy !== student.yearOfStudy
  ) {
    return { status: 403, error: "This assessment is not part of your programme and year." };
  }

  const extension = ALLOWED_FILE_TYPES[file.type];
  const storageKey = `${assessmentId}/${studentId}/${crypto.randomUUID()}${extension}`;
  const bucket = getSubmissionsBucket();
  const uploaded = await bucket.upload(storageKey, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type,
    upsert: false,
  });
  if (uploaded.error) {
    console.error(uploaded.error.message);
    return { status: 500, error: "Could not store the file. Please try again." };
  }

  const existing = await prisma.submission.findUnique({
    where: { assessmentId_studentId: { assessmentId, studentId } },
  });
  const submittedAt = new Date();
  const fileName = displayName(file.name, extension);
  const data = {
    fileName,
    storageKey,
    mimeType: file.type,
    fileSize: file.size,
    isLate: isLate(submittedAt, assessment.deadline),
    submittedAt,
  };

  try {
    const submission = existing
      ? await prisma.submission.update({
          where: { id: existing.id },
          data: { ...data, attemptCount: { increment: 1 } },
        })
      : await prisma.submission.create({
          data: { ...data, assessmentId, studentId, attemptCount: 1 },
        });

    if (existing && existing.storageKey !== storageKey) {
      await bucket.remove([existing.storageKey]);
    }

    return {
      submission: {
        id: submission.id,
        isLate: submission.isLate,
        attemptCount: submission.attemptCount,
        fileName: submission.fileName,
      },
    };
  } catch (error) {
    await bucket.remove([storageKey]);
    throw error;
  }
}
