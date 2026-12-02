export type ConversionEventName =
  | "website_visit"
  | "search_initiated"
  | "search_results_displayed"
  | "listing_opened"
  | "provider_registration_started"
  | "provider_registration_completed"
  | "booking_started"
  | "payment_initiated"
  | "booking_confirmed";

export async function trackConversionEvent(
  event: ConversionEventName,
  metadata?: Record<string, string | number | boolean>
): Promise<void> {
  try {
    await fetch("/api/v1/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, metadata }),
      keepalive: true,
    });
  } catch {
    // Non-blocking analytics
  }
}
