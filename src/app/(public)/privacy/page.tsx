import LegalPage from "../_components/LegalPage";

export const metadata = { title: "Privacy Policy - ServiceHub" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="1 November 2026"
      intro="This policy describes what personal data ServiceHub collects, why we collect it and the choices you have. (Demo content — replace with your final legal text.)"
      sections={[
        { title: "Information we collect", body: ["Account details (name, email, phone), saved addresses, booking details and messages with providers."] },
        { title: "How we use it", body: ["To process bookings, enable communication with providers, send notifications and improve the platform."] },
        { title: "Sharing", body: ["We share only the details a provider needs to complete your booking, such as your name, address and requirements."] },
        { title: "Your choices", body: ["You can update your profile, manage notification and privacy preferences, or request account deletion from Settings."] },
        { title: "Security", body: ["We use industry-standard safeguards. Never share your password with anyone."] },
      ]}
    />
  );
}
