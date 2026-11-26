import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicContainer } from "@/components/customer/PageHeader";

export default function CtaBanner() {
  return (
    <section className="bg-background py-12 sm:py-16">
      <PublicContainer>
        <div className="relative overflow-hidden rounded-[2rem] bg-primary text-primary-foreground shadow-xl">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-black/10" aria-hidden="true" />

          <div className="relative grid items-center gap-8 px-6 py-10 sm:px-10 md:grid-cols-[1.4fr_1fr] md:py-0 lg:px-14">
            <div className="md:py-14">
              <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Speak with Our Service Experts Today</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
                Tell us what needs fixing and get a clear, no-obligation quote from a verified professional — usually within the hour.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="rounded-full bg-white px-7 text-primary shadow-md hover:bg-white/90">
                  <Link href="/contact">Get a Free Quote</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-full border-2 border-white bg-transparent px-7 text-white hover:bg-white hover:text-primary">
                  <Link href="/services">Browse Services</Link>
                </Button>
              </div>
              <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground/90">
                <Phone className="h-4 w-4" /> Call us: +880 1700-000000
              </p>
            </div>

            <div className="relative mx-auto h-64 w-full max-w-xs md:mx-0 md:h-full md:min-h-[340px] md:max-w-none">
              <div className="absolute inset-x-4 bottom-0 top-4 overflow-hidden rounded-t-[3rem] md:-bottom-2 md:inset-x-0 md:top-6 md:rounded-tl-[5rem] md:rounded-tr-[1.5rem]">
                <Image src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1200&auto=format&fit=crop" alt="Friendly ServiceHub technician ready to help" fill sizes="(max-width: 768px) 80vw, 35vw" className="object-cover object-top" />
              </div>
            </div>
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
