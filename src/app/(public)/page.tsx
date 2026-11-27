import React from "react";
import HeroSection from "./_components/HeroSection";
import ServicesGrid from "./_components/ServicesGrid";
import PopularServices from "./_components/popularServices";
import HowItWorks from "./_components/HowItWorks";
import WhyChooseUs from "./_components/WhyChooseUs";
import ServiceAreas from "./_components/ServiceAreas";
import BecomeAProvider from "./_components/BecomeAProvider";
import Faq from "./_components/Faq";
import CtaBanner from "./_components/CtaBanner";

/**
 * Home page: every section has one job in the marketplace journey.
 *  1 Hero        – what we do + search
 *  2 Categories  – browse by need
 *  3 Popular     – real, bookable services with prices
 *  4 How it works / Why us – trust and clarity
 *  5 Promo       – first-booking offer
 *  7 Areas       – where we operate
 *  8 Become a provider – supply side
 *  9 FAQ  – help and SEO
 * 10 CTA         – final push
 */
export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <ServicesGrid />
      <PopularServices />
      <HowItWorks />
      <WhyChooseUs />
      <ServiceAreas />
      <BecomeAProvider />
      <Faq />
      <CtaBanner />
    </div>
  );
}
