"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Package,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  {
    href: "/run",
    label: "Run",
    icon: ClipboardList,
    description: "Shopping list by aisle",
  },
  {
    href: "/pantry",
    label: "Pantry",
    icon: Package,
    description: "What you have on hand",
  },
  {
    href: "/reports",
    label: "Reports",
    icon: BarChart3,
    description: "Prices and fast movers",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    description: "Stores, currency, backup",
  },
] as const;

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav
      className="border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85 shadow-[0_-4px_24px_oklch(0.48_0.14_145/8%)]"
      aria-label="Main"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
        {tabs.map(({ href, label, icon: Icon, description }) => {
          const active =
            pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                title={description}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}