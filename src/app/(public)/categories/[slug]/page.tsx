import React from "react";
import CategoryDetail from "./_components/CategoryDetail";

export const metadata = {
  title: "Category Details - ServiceHub",
  description: "Explore service types and bookable services in this category.",
};

export default function CategoryDetailPage({ params }: { params: { slug: string } }) {
  return <CategoryDetail slug={params.slug} />;
}
