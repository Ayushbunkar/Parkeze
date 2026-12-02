import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Contact | ParkEazy",
  description: "Reach ParkEazy driver support, partner onboarding, or enterprise sales.",
};

export default function ContactPage() {
  return (
    <PublicInfoPage
      badge="Contact"
      title="Get in Touch"
      subtitle="Reach our operations, partner onboarding, or enterprise support teams."
      ctaLabel="Open Support Ticket"
      ctaHref="/customer/account?tab=support"
      sections={[
        { heading: "Driver Support", body: "support@parkeazy.app · In-app ticket tracking available 24/7." },
        { heading: "Partner Operations", body: "partners@parkeazy.app · Onboarding assistance and gate hardware guidance." },
      ]}
    />
  );
}
