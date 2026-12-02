import * as React from "react";
import Link from "next/link";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ds";
import { PublicShell } from "./public-shell";

export function PublicInfoPage({
  badge,
  title,
  subtitle,
  ctaLabel,
  ctaHref,
  sections,
}: {
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  ctaHref?: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <PublicShell>
      <div className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <Badge variant="primary">{badge}</Badge>
          <h1 className="text-display">{title}</h1>
          <p className="text-body text-[var(--text-secondary)]">{subtitle}</p>
          {ctaLabel && ctaHref && (
            <div className="pt-2">
              <Link href={ctaHref}>
                <Button size="lg">{ctaLabel}</Button>
              </Link>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {sections.map((s) => (
            <Card key={s.heading} variant="elevated">
              <CardHeader>
                <CardTitle className="text-base">{s.heading}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {s.body}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
