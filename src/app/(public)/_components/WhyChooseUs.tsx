import React from "react";
import Image from "next/image";
import { BadgeCheck, Receipt, ThumbsUp, Timer } from "lucide-react";

const LEFT = [
  { icon: Timer, title: "Fast Response", text: "Instant booking and same-day slots for urgent jobs." },
  { icon: BadgeCheck, title: "Verified Pros", text: "ID-checked, skill-tested and rated by real customers." },
];
const RIGHT = [
  { icon: Receipt, title: "Transparent Pricing", text: "See the full price before you book. No surprises." },
  { icon: ThumbsUp, title: "Satisfaction Guarantee", text: "If it isn't right, we send someone back — free." },
];

function Callout({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="group flex items-start gap-4 rounded-xl border border-border/70 bg-card p-5 transition-[border-color,box-shadow] duration-300 ease-out hover:border-primary/50 hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.12)]">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-[transform,background-color] duration-300 ease-out group-hover:scale-105 group-hover:bg-primary/15">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{text}</p>
      </div>
    </div>
  );
}

export default function WhyChooseUs() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-0.5 w-6 rounded-full bg-primary" /> Why choose us <span className="h-0.5 w-6 rounded-full bg-primary" />
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            The Partner You Can Rely On
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Thousands of households trust ServiceHub for quality work, honest prices and friendly support.
          </p>
        </div>

        <div className="mt-12 grid items-center gap-6 lg:grid-cols-[1fr_minmax(0,420px)_1fr] lg:gap-8">
          <div className="order-2 space-y-5 lg:order-1">
            {LEFT.map((f) => <Callout key={f.title} {...f} />)}
          </div>

          <div className="order-1 lg:order-2">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-xl border-4 border-card shadow-2xl [clip-path:polygon(0_0,100%_0,100%_88%,88%_100%,0_100%)] lg:max-w-none">
              <Image
                src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1000&auto=format&fit=crop"
                alt="ServiceHub technician at work"
                fill
                sizes="(max-width: 1024px) 80vw, 420px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 rounded-xl bg-primary px-4 py-2 text-primary-foreground">
                <p className="text-2xl font-extrabold leading-none">10k+</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide opacity-90">Jobs completed</p>
              </div>
            </div>
          </div>

          <div className="order-3 space-y-5">
            {RIGHT.map((f) => <Callout key={f.title} {...f} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
