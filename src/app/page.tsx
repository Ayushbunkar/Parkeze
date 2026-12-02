import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CarFront,
  CheckCircle2,
  MapPin,
  QrCode,
  ShieldCheck,
  Star,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";
import { PublicHomeSearch } from "@/components/public/public-home-search";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ParkEazy — Smart Parking Marketplace & Gate Operations",
  description:
    "Discover verified nearby parking garages, hotel lots, and EV charging bays. Reserve in seconds with QR/PIN gate entry.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "ParkEazy — Smart Parking Marketplace",
    description:
      "Find, reserve, and unlock verified parking spaces with real-time bay availability.",
    type: "website",
  },
};

export default async function PublicHomePage() {
  let activeCities: { id: string; name: string; slug: string; state: string }[] = [];
  let approvedReviews: {
    id: string;
    customerName: string;
    rating: number;
    comment: string;
    property: { name: string };
  }[] = [];

  try {
    [activeCities, approvedReviews] = await Promise.all([
      prisma.cityConfig.findMany({
        where: { isActive: true },
        select: { id: true, name: true, slug: true, state: true },
        orderBy: { name: "asc" },
        take: 6,
      }),
      prisma.propertyReview.findMany({
        where: {
          property: { isPublished: true, verificationStatus: "APPROVED" },
        },
        include: { property: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
    ]);
  } catch {
    // Graceful render when DB is not connected yet
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ParkEazy",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://parkeazy.app",
    description:
      "Smart parking marketplace connecting drivers with verified parking properties.",
  };

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="space-y-16">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-mobility-grid p-6 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <Badge variant="teal" dot>
                Verified Real-Time Parking Marketplace
              </Badge>
              <h1 className="text-display text-[var(--text-primary)] leading-[1.08]">
                Find &amp; Reserve{" "}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#14B8A6] bg-clip-text text-transparent">
                  Verified Parking
                </span>{" "}
                Before You Arrive
              </h1>
              <p className="text-body max-w-2xl text-[var(--text-secondary)]">
                Compare live bay availability, exact parking entrance coordinates, covered garages, and EV charging hubs across hotels, offices, malls, and residential complexes.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
                  Verified Providers Only
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1.5">
                  <QrCode className="h-4 w-4 text-[var(--brand-primary)]" />
                  Anti-Replay QR &amp; PIN Gate Pass
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1.5">
                  <Zap className="h-4 w-4 text-[var(--brand-teal)]" />
                  Instant Space Locking
                </span>
              </div>
            </div>

            {/* Digital Gate Pass & Bay Preview Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-[var(--radius-xl)] border border-white/15 bg-gradient-to-br from-[#102A56] via-[#0F2347] to-[#0B1220] text-white shadow-2xl">
                <div className="relative h-40 w-full overflow-hidden">
                  <Image
                    src="/images/hero-garage.jpg"
                    alt="Verified smart covered parking garage with bay indicator lights"
                    fill
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F2347] via-[#0F2347]/40 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                    <span className="rounded-full bg-[#14B8A6]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                      CONFIRMED PASS
                    </span>
                    <span className="text-[11px] font-medium text-slate-200">
                      Sample Live Bay
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-[11px] text-slate-400">Assigned Bay</p>
                      <p className="mt-0.5 font-mono text-base font-bold text-white">B2-14</p>
                      <p className="text-[11px] text-[#5EEAD4]">Covered · EV Ready</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-[11px] text-slate-400">Gate Entry PIN</p>
                      <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-white">
                        842 910
                      </p>
                      <p className="text-[11px] text-slate-300">QR + PIN Verified</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#14B8A6]" />
                      <span className="text-slate-200">North Gate Entrance · Verified</span>
                    </div>
                    <QrCode className="h-5 w-5 text-slate-200" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <PublicHomeSearch />
          </div>
        </section>

        {/* Verified Parking Environments Showcase */}
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-h1">Parking Spaces Built for Every Trip</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Covered smart garages, dedicated EV charging bays, and verified hotel &amp; commercial lots.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: "Smart Covered Garages",
                subtitle: "24/7 CCTV, clear bay numbering, and instant QR gate access.",
                image: "/images/hero-garage.jpg",
                badge: "Covered Bays",
              },
              {
                title: "EV Charging Hubs",
                subtitle: "Filter for dedicated EV charging bays with verified availability.",
                image: "/images/ev-charging-bay.jpg",
                badge: "EV Ready",
              },
              {
                title: "Hotels & Commercial Lots",
                subtitle: "Book authorized hotel, office, and shopping complex spaces.",
                image: "/images/hotel-valet-lot.jpg",
                badge: "Verified Partners",
              },
            ].map((spot) => (
              <Card key={spot.title} variant="elevated" className="overflow-hidden card-interactive">
                <div className="relative h-44 w-full">
                  <Image
                    src={spot.image}
                    alt={spot.title}
                    fill
                    className="object-cover"
                  />
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{spot.title}</CardTitle>
                    <Badge variant="teal">{spot.badge}</Badge>
                  </div>
                  <CardDescription>{spot.subtitle}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-h1">How ParkEazy Works</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Built for fast driver checkouts and effortless gate verification.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Search Live Inventory",
                desc: "Filter by arrival time, duration, vehicle type, EV charging, and covered bays.",
                icon: <MapPin className="h-5 w-5 text-[var(--brand-primary)]" />,
              },
              {
                step: "02",
                title: "Reserve & Pay Securely",
                desc: "Spaces are atomically held during checkout with server-verified Razorpay payments.",
                icon: <ShieldCheck className="h-5 w-5 text-[var(--brand-teal)]" />,
              },
              {
                step: "03",
                title: "Scan QR or PIN at Gate",
                desc: "Navigate straight to the property entrance and check in with your digital pass.",
                icon: <QrCode className="h-5 w-5 text-[var(--brand-primary)]" />,
              },
            ].map((item) => (
              <Card key={item.step} variant="elevated" className="card-interactive">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    {item.icon}
                    <span className="font-mono text-xs font-bold text-[var(--text-subtle)]">
                      {item.step}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base">{item.title}</CardTitle>
                  <CardDescription>{item.desc}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {/* Customer & Provider Benefits */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card variant="elevated">
            <CardHeader>
              <Badge variant="primary">For Drivers</Badge>
              <CardTitle className="mt-2">Zero Circling. Guaranteed Bay.</CardTitle>
              <CardDescription>
                Transparent hourly/daily pricing, exact entrance navigation, and in-app extensions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--brand-teal)]" />
                Save multiple vehicles &amp; favorite garages
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--brand-teal)]" />
                Extend active sessions directly from your phone
              </p>
              <div className="pt-2">
                <Link href="/register">
                  <Button>Create Driver Account</Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card variant="elevated">
            <CardHeader>
              <Badge variant="teal">For Property Owners</Badge>
              <CardTitle className="mt-2">Monetize Idle Capacity Safely</CardTitle>
              <CardDescription>
                Strict reserved-capacity protection, multi-property switching, and attendant gate tools.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--brand-primary)]" />
                Marketplace allocation never exceeds authorized capacity
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--brand-primary)]" />
                Transparent gross, commission, and settlement ledger
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link href="/list-your-parking">
                  <Button variant="teal" leftIcon={<Building2 className="h-4 w-4" />}>
                    List Your Parking
                  </Button>
                </Link>
                <Link href="/solutions/parking-owners">
                  <Button variant="outline">Learn More</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Property Categories */}
        <section className="space-y-4">
          <h2 className="text-h2">Parking Property Categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Hotels", href: "/solutions/hotels" },
              { label: "Residential", href: "/solutions/residential" },
              { label: "Businesses", href: "/solutions/businesses" },
              { label: "Parking Owners", href: "/solutions/parking-owners" },
              { label: "EV Hubs", href: "/explore" },
              { label: "Commercial Malls", href: "/explore" },
            ].map((cat) => (
              <Link
                key={cat.label}
                href={cat.href}
                className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-sm font-semibold hover:border-[var(--brand-primary)]"
              >
                <CarFront className="h-4 w-4 text-[var(--brand-primary)]" />
                {cat.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Active Cities (Real DB) */}
        {activeCities.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-h2">Popular Parking Cities</h2>
              <Link href="/cities" className="text-sm font-medium text-[var(--brand-primary)] hover:underline">
                All cities →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {activeCities.map((c) => (
                <Link
                  key={c.id}
                  href={`/cities/${c.slug}`}
                  className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 hover:border-[var(--brand-teal)]"
                >
                  <p className="font-semibold text-sm">{c.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{c.state}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Real Approved Reviews */}
        <section className="space-y-4">
          <h2 className="text-h2">Verified Driver Reviews</h2>
          {approvedReviews.length === 0 ? (
            <Card>
              <CardContent className="pt-5 text-sm text-[var(--text-muted)]">
                Verified customer reviews from completed bookings appear here once published.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {approvedReviews.map((r) => (
                <Card key={r.id} variant="elevated">
                  <CardContent className="pt-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{r.customerName}</span>
                      <Badge variant="teal">
                        <Star className="h-3 w-3" /> {r.rating}/5
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{r.property.name}</p>
                    <p className="text-sm text-[var(--text-secondary)]">{r.comment}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Bottom CTA & FAQ */}
        <section className="rounded-[var(--radius-2xl)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-h2">Ready to park smarter or monetize your lot?</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Explore FAQs, pricing, or start your account in under two minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/faq">
              <Button variant="outline">Read FAQ</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
