"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { LinkSquare01Icon } from "@hugeicons/core-free-icons";

import { NotificationsPanel } from "@/components/layout/notifications-panel";
import { SidebarUserMenu } from "@/components/layout/sidebar-user-menu";

export function SiteHeader() {
  return (
    <header className="bg-sidebar sticky top-0 z-50 flex w-full items-center border-b border-sidebar-border">
      <div className="flex h-(--header-height) w-full items-center justify-between gap-4 px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-2xl font-semibold leading-none tracking-tight text-black dark:text-white select-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/procenter/favicon.png"
            alt="Procenter"
            width={40}
            height={40}
            className="size-10 object-contain"
          />
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/careers"
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir a página pública de candidaturas"
            className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-slate-100/80 px-3 text-sm font-medium text-slate-600 outline-none hover:bg-slate-200 hover:text-theme focus-visible:ring-2 focus-visible:ring-theme/40 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <HugeiconsIcon icon={LinkSquare01Icon} className="size-4" />
            <span className="hidden sm:inline">Página de candidaturas</span>
          </a>
          <NotificationsPanel />
          <SidebarUserMenu variant="header" />
        </div>
      </div>
    </header>
  );
}
