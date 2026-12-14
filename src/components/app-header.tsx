import { GraduationCapIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SwitchRoleButton } from "@/components/switch-role-button";
import { Badge } from "@/components/ui/badge";

export function AppHeader({
  roleLabel,
  nav,
  identity,
}: {
  roleLabel: string;
  nav: NavItem[];
  identity?: ReactNode;
}) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <GraduationCapIcon className="size-5" />
          Registry
        </Link>
        <NavLinks items={nav} />
        <div className="ml-auto flex items-center gap-3">
          {identity}
          <Badge variant="outline">{roleLabel}</Badge>
          <SwitchRoleButton />
        </div>
      </div>
    </header>
  );
}
