import { GraduationCapIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SwitchRoleButton } from "@/components/switch-role-button";
import { Badge } from "@/components/ui/badge";

// Two rows below md (brand + role controls, then a scrolling nav row), one row from md up.
// DOM order keeps the nav right after the logo for keyboard users.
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
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 px-4 sm:px-6 md:flex-nowrap md:gap-x-6">
        <Link href="/" className="flex h-14 items-center gap-2 text-sm font-semibold">
          <GraduationCapIcon className="size-5" />
          Registry
        </Link>
        <NavLinks
          items={nav}
          className="order-last -mx-4 w-[calc(100%+2rem)] border-t px-2 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-4 md:order-none md:mx-0 md:w-auto md:border-t-0 md:px-0"
        />
        <div className="ml-auto flex items-center gap-3">
          {identity}
          <Badge variant="outline">{roleLabel}</Badge>
          <SwitchRoleButton />
        </div>
      </div>
    </header>
  );
}
