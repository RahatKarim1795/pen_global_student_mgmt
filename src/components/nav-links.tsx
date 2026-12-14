"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string };

export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  const [root] = items;

  return (
    <nav aria-label="Main" className={cn("flex items-center overflow-x-auto text-sm", className)}>
      {items.map((item) => {
        const active =
          item === root ? pathname === item.href : pathname.startsWith(item.href);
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
