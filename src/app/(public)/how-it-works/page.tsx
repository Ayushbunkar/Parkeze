import type { Metadata } from "next";
import { PublicInfoPage } from "@/components/public/public-info-page";

export const metadata: Metadata = {
  title: "How It Works | ParkEazy",
  description: "Search, reserve, pay securely, and scan your QR pass at the gate.",
};

export default function HowItWorksPage() {
  return (
    <PublicInfoPage
      badge="How It Works"
      title="Park in Three Simple Steps"
      subtitle="From live search to contactless QR/PIN gate entry."
      ctaLabel="Find Parking Now"
      ctaHref="/customer/search"
      sections={[
        { heading: "1. Search Real-Time Inventory", body: "Filter by arrival time, duration, vehicle type, EV charging, and covered bays." },
        { heading: "2. Hold & Pay Securely", body: "Your bay is atomically locked while you complete Razorpay checkout with server-verified signatures." },
        { heading: "3. Scan & Park", body: "Present your anti-replay QR pass or 6-digit PIN at the entrance gate." },
        { heading: "4. Extend Anytime", body: "Running late? Extend your active booking directly from your phone." },
      ]}
    />
  );
}
