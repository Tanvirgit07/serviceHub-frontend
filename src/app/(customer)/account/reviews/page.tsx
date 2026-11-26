import { Suspense } from "react";
import MyReviews from "./_components/MyReviews";

export const metadata = { title: "My Reviews - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MyReviews />
    </Suspense>
  );
}
