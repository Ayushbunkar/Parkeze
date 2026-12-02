import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "For Businesses & Fleets | ParkEazy",
  description: "Corporate commuter plans, monthly subscriptions, and centralized billing.",
};

export default function BusinessesPage() {
  return (
    <PublicInfoPage
      badge="Enterprise & Fleets"
      title="ParkEazy for Businesses"
      subtitle="Equip employees and commercial fleets with monthly parking subscriptions and consolidated GST-ready invoices."
      ctaLabel="Create Corporate Account"
      ctaHref="/register"
      sections={[
        { heading: "Monthly Subscriptions", body: "Predictable monthly commuter passes near offices and transit hubs." },
        { heading: "Audit-Ready Invoices", body: "Every booking includes itemized base, platform fee, and tax breakdowns." },
      ]}
    />
  );
}
