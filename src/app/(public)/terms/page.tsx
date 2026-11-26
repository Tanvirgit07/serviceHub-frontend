import LegalPage from "../_components/LegalPage";

export const metadata = { title: "Terms & Conditions - ServiceHub" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="1 November 2026"
      intro="These terms explain how customers and service providers may use ServiceHub. By creating an account or submitting a booking you agree to them. (Demo content — replace with your final legal text.)"
      sections={[
        { title: "Using ServiceHub", body: ["ServiceHub is a marketplace that connects customers with independent service providers. We do not perform the services ourselves.", "You must provide accurate information and keep your account secure."] },
        { title: "Bookings", body: ["Submitting a booking is a request. A booking is confirmed only after the provider accepts it.", "Providers may decline or propose a different time."] },
        { title: "Payments & refunds", body: ["Prices are shown before you pay and include any platform fee.", "Eligible refunds are returned to the original payment method after a cancellation is approved."] },
        { title: "Cancellation policy", body: ["You can cancel free of charge up to 24 hours before the scheduled time.", "Later cancellations may incur a fee set by the provider."] },
        { title: "Reviews", body: ["Only customers with a completed order can leave a review. Reviews must be honest and respectful."] },
        { title: "Disputes", body: ["If something goes wrong, open a support ticket from your dashboard. Our team will review the booking and help resolve it."] },
      ]}
    />
  );
}
