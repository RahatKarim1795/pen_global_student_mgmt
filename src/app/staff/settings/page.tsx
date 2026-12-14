import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "@/components/settings-form";
import { Card, CardContent } from "@/components/ui/card";
import { getSettings } from "@/lib/settings";
import { timezoneOptions } from "@/lib/timezones";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Currency and timezone for the whole registry. Changing the currency relabels amounts. It does not convert them."
      />
      <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-muted" />}>
        <SettingsPanel />
      </Suspense>
    </>
  );
}

async function SettingsPanel() {
  const settings = await getSettings();
  return (
    <Card>
      <CardContent>
        <SettingsForm
          currency={settings.currency}
          timezone={settings.timezone}
          timezones={timezoneOptions(settings.timezone)}
        />
      </CardContent>
    </Card>
  );
}
