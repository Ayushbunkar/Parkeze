import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "For Parking Owners | ParkEazy",
  description: "Earn predictable revenue from private driveways, garages, and commercial parking lots.",
  alternates: { canonical: "/solutions/parking-owners" },
};

export default function ParkingOwnersPage() {
  return (
    <PublicInfoPage
      badge="For Parking Owners"
      title="Earn More From Your Authorized Parking Spaces"
      subtitle="Whether you operate 10 bays or 1,000, ParkEazy gives you full control over capacity, pricing, and gate verification."
      ctaLabel="Register as a Provider"
      ctaHref="/onboarding/provider"
      sections={[
        { heading: "How Providers Earn", body: "Set hourly, daily, and overnight rates. Receive transparent net payouts after platform commission." },
        { heading: "How Verification Works", body: "Submit ownership/lease documents once. Approved properties publish immediately to drivers." },
        { heading: "How Booking Management Works", body: "Track live occupancy, block maintenance windows, and manage walk-ins from one dashboard." },
        { heading: "Commission & Settlements", body: "15% standard marketplace commission on completed stays with full audit-ready statements." },
      ]}
    />
  );
}
