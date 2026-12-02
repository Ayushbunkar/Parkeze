import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "FAQ | ParkEazy",
  description: "Frequently asked questions about booking, cancellations, QR passes, and provider payouts.",
};

export default function FaqPage() {
  return (
    <PublicInfoPage
      badge="FAQ"
      title="Frequently Asked Questions"
      subtitle="Quick answers for drivers, attendants, and parking providers."
      sections={[
        { heading: "How do I enter the parking garage?", body: "Show your QR pass or 6-digit PIN from My Bookings to the gate attendant or scanner." },
        { heading: "What if I stay past my end time?", body: "Your property's configured grace period applies first; any additional time is billed at the property's overtime rate." },
        { heading: "Can I cancel or reschedule?", body: "Yes, upcoming confirmed bookings can be cancelled or rescheduled from My Account subject to the property policy." },
        { heading: "When are provider payouts settled?", body: "Earnings are tracked in real time on the ledger and settled after finance review." },
      ]}
    />
  );
}
