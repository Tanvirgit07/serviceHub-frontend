"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Briefcase, Building2, ClipboardList, LogOut, MessageSquare, Wallet } from "lucide-react";
import { useStaffTeamThread } from "@/features/notifications/teamChatApi";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { roleLabel, staffPortalApi } from "@/features/staff/api";
import RealtimeProvider from "@/features/notifications/RealtimeProvider";

const NAV = [
  { href: "/staff", label: "My Jobs", icon: ClipboardList },
  { href: "/staff/earnings", label: "Earnings & Pay", icon: Wallet },
  { href: "/staff/messages", label: "Messages", icon: MessageSquare },
];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { data: teamThread } = useStaffTeamThread(Boolean(session?.user?.id));
  const teamUnread = teamThread?.unread ?? 0;
  const me = useQuery({
    queryKey: ["staff", "me"],
    queryFn: staffPortalApi.me,
    retry: 1,
  });

  return (
    <RealtimeProvider>
      <div className="min-h-screen bg-muted/20">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold text-sm sm:text-base">
                  {me.data?.business.businessName ?? "Staff Portal"}
                </span>
                {me.data?.role && (
                  <Badge variant="secondary" className="hidden sm:inline-flex gap-1 text-[11px]">
                    <Briefcase className="h-3 w-3" />
                    {roleLabel(me.data.role)}
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                Signed in as {me.data?.name ?? session?.user?.name ?? "Staff"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 rounded-md border bg-muted/40 p-1">
              {NAV.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors",
                      active ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {item.href === "/staff/messages" && teamUnread > 0 && (
                      <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                        {teamUnread > 99 ? "99+" : teamUnread}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-md"
              onClick={() => signOut({ callbackUrl: "/signin" })}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </RealtimeProvider>
  );
}
