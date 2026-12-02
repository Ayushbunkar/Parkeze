import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Pricing | ParkEazy",
  description: "Transparent driver booking fees and partner commission structure.",
};

export default function PricingPublicPage() {
  return (
    <PublicInfoPage
      badge="Transparent Pricing"
      title="Simple, Fair Marketplace Pricing"
      subtitle="No hidden fees for drivers and performance-based commissions for parking providers."
      ctaLabel="Get Started"
      ctaHref="/register"
      sections={[
        { heading: "For Drivers", body: "Pay the property's hourly, daily, or overnight rate plus a transparent 5% platform service fee and applicable local taxes." },
        { heading: "For Parking Providers", body: "Free to onboard and list verified properties. Standard 15% marketplace commission only on completed bookings." },
      ]}
    />
  );
}
