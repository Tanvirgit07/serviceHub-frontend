"use client";

import React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import TicketListLive from "@/components/support/TicketListLive";
import DisputesListLive from "@/components/support/DisputesListLive";

/** The live part of the customer Help & Support page: My tickets + My disputes. */
export default function SupportLive() {
  return (
    <>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3"><h2 className="text-base font-bold">My tickets</h2><Button asChild size="sm" className="gap-1.5 rounded-xl"><Link href="/account/support/new"><Plus className="h-4 w-4" />New ticket</Link></Button></div>
        <TicketListLive basePath="/account/support" onNew={() => (window.location.href = "/account/support/new")} />
      </section>
      <DisputesListLive basePath="/account/disputes" />
    </>
  );
}
