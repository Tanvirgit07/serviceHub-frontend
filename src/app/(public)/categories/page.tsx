import React from "react";
import CategoriesExplorer from "./_components/CategoriesExplorer";

export const metadata = {
  title: "Categories - ServiceHub",
  description: "Browse every service category on ServiceHub: cleaning, appliances, plumbing, electrical, painting and more.",
};

export default function CategoriesPage() {
  return <CategoriesExplorer />;
}
