import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ds";

export default function OfflinePage() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] px-4">
      <Card variant="elevated" className="max-w-md w-full text-center">
        <CardHeader>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
            <WifiOff className="h-6 w-6" />
          </div>
          <CardTitle className="mt-3 text-xl">You&apos;re Offline</CardTitle>
          <CardDescription>
            ParkEazy requires an active connection to check live parking availability and confirm reservations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/customer">
            <Button className="w-full">Retry Connection</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
