import Reviews from "./_components/Reviews";
import ReviewsLive from "./_components/ReviewsLive";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";

export const metadata = {
  title: "Reviews - Provider Portal",
  description: "See what customers say and reply to their feedback.",
};

export default function ReviewsPage() {
  return USE_BACKEND_REVIEWS ? <ReviewsLive /> : <Reviews />;
}
