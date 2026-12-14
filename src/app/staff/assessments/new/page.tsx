import { Suspense } from "react";
import { AssessmentForm } from "@/components/assessment-form";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export default function NewAssessmentPage() {
  return (
    <>
      <PageHeader
        title="New assessment"
        description="Students on the module's programme and year can hand in work while it is open."
      />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-muted" />}>
        <NewAssessmentForm />
      </Suspense>
    </>
  );
}

async function NewAssessmentForm() {
  const [settings, modules] = await Promise.all([
    getSettings(),
    prisma.module.findMany({
      include: { programme: { select: { code: true } } },
      orderBy: [{ programme: { code: "asc" } }, { yearOfStudy: "asc" }, { code: "asc" }],
    }),
  ]);

  return (
    <Card>
      <CardContent>
        <AssessmentForm
          timezone={settings.timezone}
          modules={modules.map((module) => ({
            id: module.id,
            label: `${module.code} · ${module.title} · ${module.programme.code} Year ${module.yearOfStudy}`,
          }))}
        />
      </CardContent>
    </Card>
  );
}
