"use client";

import React, { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { MessageSquare, Users } from "lucide-react";
import ChatLive from "@/components/notifications/ChatLive";
import TeamChatLive from "@/components/notifications/TeamChatLive";
import { useConversations } from "@/features/notifications/hooks";
import { useProviderTeamThreads } from "@/features/notifications/teamChatApi";
import { cn } from "@/lib/utils";

type ChatTab = "customers" | "team";

export default function ProviderMessagesLive() {
  const { data } = useSession();
  const [tab, setTab] = useState<ChatTab>("customers");
  const { data: convs } = useConversations();
  const { data: teamData } = useProviderTeamThreads(Boolean(data?.user?.id));

  const customerUnread = useMemo(
    () => (convs?.items ?? []).reduce((sum, c) => sum + (c.unread ?? 0), 0),
    [convs?.items],
  );
  const teamUnread = teamData?.meta.unread ?? 0;

  return (
    <div className="px-6 py-4">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Messages</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {tab === "customers"
                ? "Chat with customers about their bookings and service requests."
                : "Communicate privately with your staff members about jobs and schedules."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Message channels"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "customers"}
              onClick={() => setTab("customers")}
              className={cn(
                "relative flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-all",
                tab === "customers"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Customers</span>
              {customerUnread > 0 && (
                <>
                  <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {customerUnread > 99 ? "99+" : customerUnread}
                  </span>
                  <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "team"}
              onClick={() => setTab("team")}
              className={cn(
                "relative flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-all",
                tab === "team"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="h-4 w-4" />
              <span>Staff / Team</span>
              {teamUnread > 0 && (
                <>
                  <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {teamUnread > 99 ? "99+" : teamUnread}
                  </span>
                  <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {data?.user?.id &&
          (tab === "customers" ? (
            <ChatLive me={{ id: data.user.id, role: "PROVIDER" }} height="h-[calc(100vh-11.5rem)]" />
          ) : (
            <TeamChatLive me={{ id: data.user.id, role: "PROVIDER" }} height="h-[calc(100vh-11.5rem)]" />
          ))}
      </div>
    </div>
  );
}
