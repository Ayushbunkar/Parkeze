import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "For Hotels | ParkEazy",
  description: "Monetize hotel valet and guest parking inventory during off-peak hours.",
};

export default function HotelsPage() {
  return (
    <PublicInfoPage
      badge="Hospitality Solutions"
      title="ParkEazy for Hotels"
      subtitle="Protect guest-reserved capacity while opening surplus garage bays to verified city drivers."
      ctaLabel="Apply as a Hotel Partner"
      ctaHref="/onboarding/provider"
      sections={[
        { heading: "Guest Capacity Protection", body: "Lock your hotel-reserved bays first so guests always have guaranteed parking." },
        { heading: "Valet & Gate Integration", body: "Attendants verify arrivals via QR pass or 6-digit PIN with automated overtime tracking." },
      ]}
    />
  );
}
