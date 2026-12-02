import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Cancellation and Refund Policy | ParkEazy",
  description: "Refund eligibility, platform fees, and cancellation windows on ParkEazy.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <PublicInfoPage
      badge="Legal"
      title="Cancellation and Refund Policy"
      subtitle="Clear rules for cancellations, no-shows, and server-verified Razorpay refunds."
      sections={[
        { heading: "Eligible Cancellations", body: "Bookings cancelled before the property's cutoff window release the refundable base and tax amounts." },
        { heading: "Refund Processing", body: "Approved refunds are initiated via Razorpay and tracked in your Payment History." },
      ]}
    />
  );
}
