import React from "react";
import { Quote } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Stars } from "@/components/customer/Stars";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { TESTIMONIALS, getInitials, formatDate } from "@/data/customerData";

export default function Testimonials() {
  const items = TESTIMONIALS.slice(0, 3);
  return (
    <section className="bg-muted/40 py-16 sm:py-24">
      <PublicContainer>
        <SectionHeading align="center" eyebrow="Testimonials" title="What Our Clients Say" description="Real reviews from people who booked through ServiceHub." />

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <figure key={t.id} className="relative flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
              <Quote className="absolute right-5 top-5 h-8 w-8 text-primary/15" aria-hidden="true" />
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 ring-2 ring-primary/20">
                  <AvatarImage src={t.avatar} alt={t.author} />
                  <AvatarFallback>{getInitials(t.author)}</AvatarFallback>
                </Avatar>
                <figcaption>
                  <p className="text-sm font-bold text-foreground">{t.author}</p>
                  <p className="text-[11px] text-muted-foreground">Verified customer · {formatDate(t.date, { month: "short", year: "numeric" })}</p>
                </figcaption>
              </div>
              <Stars value={t.rating} size="md" className="mt-4" />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">“{t.comment}”</blockquote>
            </figure>
          ))}
        </div>

        <div className="mx-auto mt-10 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-border bg-card px-6 py-3 shadow-sm">
          <span className="text-2xl font-extrabold text-foreground">4.9</span>
          <Stars value={5} size="md" />
          <span className="text-sm text-muted-foreground">—</span>
          <span className="text-sm font-semibold text-foreground">1,200+ verified reviews</span>
        </div>
      </PublicContainer>
    </section>
  );
}
