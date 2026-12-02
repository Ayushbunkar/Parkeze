import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "About ParkEazy",
  description: "Building trustworthy urban parking infrastructure for drivers and property owners.",
};

export default function AboutPage() {
  return (
    <PublicInfoPage
      badge="About Us"
      title="Modernizing Urban Mobility"
      subtitle="ParkEazy connects drivers with verified, high-trust parking inventory across cities."
      sections={[
        { heading: "Our Mission", body: "Eliminate circling for parking by making real-time bay availability searchable, reservable, and verifiable." },
        { heading: "Trust & Reliability", body: "Every provider undergoes KYC verification before publishing, and every booking is backed by atomic database locking." },
      ]}
    />
  );
}
