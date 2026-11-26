import React from "react";
import Link from "next/link";
import { PublicContainer } from "@/components/customer/PageHeader";

export interface LegalSection {
  title: string;
  body: string[];
}

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <div className="bg-muted/30 py-12 sm:py-16">
      <PublicContainer>
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Legal</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
          <p className="mt-2 text-xs text-muted-foreground">Last updated: {updated}</p>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground sm:text-base">{intro}</p>

          <div className="mt-8 space-y-6">
            {sections.map((s, i) => (
              <section key={s.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <h2 className="text-base font-semibold text-foreground">
                  <span className="mr-2 text-primary">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </h2>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
                  {s.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            Questions? <Link href="/contact" className="font-semibold text-primary underline-offset-4 hover:underline">Contact us</Link>.
          </p>
        </div>
      </PublicContainer>
    </div>
  );
}
