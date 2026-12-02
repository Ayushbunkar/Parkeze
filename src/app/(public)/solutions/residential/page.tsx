import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "For Residential Societies | ParkEazy",
  description: "Manage visitor parking, resident permits, and approved daytime bay sharing.",
};

export default function ResidentialPage() {
  return (
    <PublicInfoPage
      badge="Residential Communities"
      title="ParkEazy for Residential Societies"
      subtitle="Digitize visitor entry, prevent unauthorized parking, and optionally monetize daytime visitor bays."
      ctaLabel="Onboard Your Society"
      ctaHref="/onboarding/provider"
      sections={[
        { heading: "Gate Security & LPR", body: "Every entry is tied to a verified customer profile, vehicle plate, and time-boxed QR pass." },
        { heading: "Scheduled Blackout Windows", body: "Automatically restrict external bookings during resident events or maintenance hours." },
      ]}
    />
  );
}
