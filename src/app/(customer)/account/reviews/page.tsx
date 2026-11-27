import { Suspense } from "react";
import MyReviews from "./_components/MyReviews";
import MyReviewsLive from "./_components/MyReviewsLive";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";

export const metadata = { title: "My Reviews - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      {USE_BACKEND_REVIEWS ? <MyReviewsLive /> : <MyReviews />}
    </Suspense>
  );
}
