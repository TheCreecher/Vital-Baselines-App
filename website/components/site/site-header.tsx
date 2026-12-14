"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/cms/brand-logo";
import { EditSitePill } from "@/components/cms/staff-links";
import { NAV } from "@/lib/copy";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-0">
        <Link href="/" className="flex items-center gap-2.5 self-start sm:self-auto">
          <BrandLogo place="brand" />
          <span className="font-display text-lg font-semibold tracking-tight">Vital Baselines</span>
        </Link>
        <nav aria-label="Main" className="-mx-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max items-center gap-0.5 whitespace-nowrap text-[13px] sm:gap-1 sm:text-sm">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "block rounded-full bg-primary px-2.5 py-1.5 font-semibold text-primary-foreground sm:px-3.5"
                        : "block rounded-full px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-card hover:text-foreground sm:px-3.5"
                    }>
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <EditSitePill />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
