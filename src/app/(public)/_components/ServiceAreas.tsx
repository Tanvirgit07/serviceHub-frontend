import React from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { SectionHeading } from "@/components/customer/PageHeader";
import { Button } from "@/components/ui/button";

const AREAS = ["Banani", "Gulshan", "Baridhara", "Dhanmondi", "Mohammadpur", "Mirpur", "Uttara", "Bashundhara", "Badda", "Mohakhali", "Motijheel", "Malibagh"];
const SOON = ["Chattogram", "Sylhet", "Gazipur"];

/** Tells visitors where ServiceHub operates; each area deep-links into the service list. */
export default function ServiceAreas() {
  return (
    <section className="py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Service Areas"
              title="Available across Dhaka, growing city by city."
              description="Pick your neighbourhood to see professionals who can reach you today. We are expanding to more cities soon."
            />
            <Button asChild size="lg" className="mt-6 rounded-full px-7 font-semibold">
              <Link href="/services">
                Find pros near me <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Live in Dhaka</p>
              <div className="flex flex-wrap gap-2.5">
                {AREAS.map((a) => (
                  <Link
                    key={a}
                    href={`/services?location=${encodeURIComponent(a)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:text-primary"
                  >
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {a}
                  </Link>
                ))}
              </div>

              <div className="mt-6 border-t border-border pt-5">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Coming soon</p>
                <div className="flex flex-wrap gap-2.5">
                  {SOON.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
