import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ClassificationBadge } from "@/components/result-badges";
import { recordValue } from "@/components/record";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default function StudentResultsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <StudentResults />
    </Suspense>
  );
}

async function StudentResults() {
  const session = await getSession();
  if (session?.role !== "student") redirect("/");

  const grades = await prisma.grade.findMany({
    where: { studentId: session.student.id },
    include: { assessment: { include: { module: true } } },
    orderBy: { assessment: { deadline: "asc" } },
  });
  // Unpublished scores and withhold reasons stay on the server.
  const results = grades.map((grade) => ({
    id: grade.id,
    title: grade.assessment.title,
    moduleLabel: `${grade.assessment.module.code} · ${grade.assessment.module.title}`,
    ...(grade.status === "PUBLISHED"
      ? { published: true as const, score: grade.score }
      : { published: false as const }),
  }));

  return (
    <>
      <PageHeader
        title="Results"
        description="Published marks show a score and a classification. Anything else is still with the Registry."
      />
      {results.length === 0 ? (
        <Card>
          <CardContent>
            <p className="py-10 text-center text-sm text-muted-foreground">No results have been recorded yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((result) =>
            result.published ? (
              <Card key={result.id}>
                <CardHeader>
                  <CardDescription>{result.moduleLabel}</CardDescription>
                  <CardTitle>{result.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-4">
                  <p className={cn("text-2xl font-semibold", recordValue)}>{result.score}</p>
                  <ClassificationBadge score={result.score} />
                </CardContent>
              </Card>
            ) : (
              <Card key={result.id}>
                <CardHeader>
                  <CardDescription>{result.moduleLabel}</CardDescription>
                  <CardTitle>{result.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">Results not yet published.</p>
                </CardContent>
              </Card>
            ),
          )}
        </div>
      )}
    </>
  );
}
