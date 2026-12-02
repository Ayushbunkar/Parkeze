import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Privacy Policy | ParkEazy",
  description: "How ParkEazy protects customer, vehicle, and payment information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PublicInfoPage
      badge="Legal"
      title="Privacy Policy"
      subtitle="Data minimization, encryption, and strict PII protection across ParkEazy."
      sections={[
        { heading: "Data Protection", body: "Payment credentials are processed exclusively by Razorpay; ParkEazy never stores raw card details." },
        { heading: "Analytics & Offline Cache", body: "Conversion analytics strip PII, and our PWA service worker never caches private customer or payment routes." },
      ]}
    />
  );
}
