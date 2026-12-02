import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Legal — Terms, Privacy & Refunds | ParkEazy",
  description: "ParkEazy Terms of Service, Privacy Policy, and Cancellation & Refund Policy.",
};

export default function LegalPage() {
  return (
    <PublicInfoPage
      badge="Legal"
      title="Terms, Privacy & Refund Policies"
      subtitle="Platform terms governing ParkEazy drivers, parking providers, and payment processing."
      sections={[
        { heading: "Terms of Service", body: "Bookings grant a time-boxed license to occupy an assigned bay at a verified partner facility." },
        { heading: "Privacy Policy", body: "Customer PII and vehicle plates are encrypted in transit and never cached by offline service workers." },
        { heading: "Refund Policy", body: "Eligible cancellations before the property cutoff release the base and tax amounts; platform fees may be non-refundable." },
      ]}
    />
  );
}
