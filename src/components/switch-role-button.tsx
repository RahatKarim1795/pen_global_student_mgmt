"use client";

import { ArrowLeftRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";

export function SwitchRoleButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-busy={pending}
      className="relative after:absolute after:inset-x-0 after:-inset-y-2"
      onClick={() =>
        startTransition(async () => {
          await fetch("/api/session", { method: "DELETE" });
          router.push("/");
          router.refresh();
        })
      }
    >
      {pending ? <Spinner /> : <ArrowLeftRightIcon />}
      Switch role
    </Button>
  );
}
