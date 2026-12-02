import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Help Centre | ParkEazy",
  description: "Guides for drivers, gate attendants, and parking property managers.",
};

export default function HelpCentrePage() {
  return (
    <PublicInfoPage
      badge="Help Centre"
      title="ParkEazy Help Centre"
      subtitle="Guides and troubleshooting for drivers and facility staff."
      ctaLabel="Go to My Account Support"
      ctaHref="/customer/account?tab=support"
      sections={[
        { heading: "Driver Guides", body: "Managing vehicles, extending active sessions, and downloading receipts." },
        { heading: "Attendant Guides", body: "Using the mobile QR scanner, manual PIN fallback, and logging incident reports." },
      ]}
    />
  );
}
