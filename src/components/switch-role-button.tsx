"use client";

import { ArrowLeftRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

export function SwitchRoleButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await fetch("/api/session", { method: "DELETE" });
          router.push("/");
          router.refresh();
        })
      }
    >
      <ArrowLeftRightIcon />
      Switch role
    </Button>
  );
}
