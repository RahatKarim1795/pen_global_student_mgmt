"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string };

type NavLinksProps = { items: NavItem[]; className?: string };

// usePathname is URL data: on dynamic routes it must sit inside Suspense. The fallback
// renders the same links without the active pill so the header doesn't shift.
export function NavLinks(props: NavLinksProps) {
  return (
    <Suspense fallback={<NavList {...props} pathname={null} />}>
      <ActiveNavList {...props} />
    </Suspense>
  );
}

function ActiveNavList(props: NavLinksProps) {
  return <NavList {...props} pathname={usePathname()} />;
}

function NavList({ items, className, pathname }: NavLinksProps & { pathname: string | null }) {
  const [root] = items;

  return (
    <nav aria-label="Main" className={cn("flex items-center overflow-x-auto text-sm", className)}>
      {items.map((item) => {
        const active =
          pathname !== null &&
          (item === root ? pathname === item.href : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="group flex min-h-11 shrink-0 items-center px-1"
          >
            <span
              className={cn(
                "rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors duration-150 group-hover:text-foreground",
                active && "bg-muted font-medium text-foreground",
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
