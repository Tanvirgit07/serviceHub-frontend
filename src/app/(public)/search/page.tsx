import React, { Suspense } from "react";
import ServiceResults from "../services/_components/ServiceResults";

export const metadata = {
  title: "Search Results - ServiceHub",
  description: "Search results for services and providers on ServiceHub",
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] p-16 text-center text-sm text-muted-foreground">Searching…</div>}>
      <ServiceResults mode="search" />
    </Suspense>
  );
}
