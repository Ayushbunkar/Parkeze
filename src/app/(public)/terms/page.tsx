import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "Terms and Conditions | ParkEazy",
  description: "Terms and conditions governing use of the ParkEazy parking marketplace.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PublicInfoPage
      badge="Legal"
      title="Terms and Conditions"
      subtitle="Rules and obligations for drivers, parking providers, and platform operators."
      sections={[
        { heading: "1. Reservation License", body: "A confirmed booking grants a time-limited license to park one matching vehicle in the assigned bay." },
        { heading: "2. Overtime & Compliance", body: "Stays exceeding the scheduled end time plus configured grace period incur overtime charges." },
      ]}
    />
  );
}
