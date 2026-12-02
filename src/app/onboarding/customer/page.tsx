"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CarFront, CheckCircle2, PhoneCall, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  ThemeToggle,
  useToast,
} from "@/components/ds";
import { useSession } from "@/lib/auth-client";

export default function CustomerOnboardingPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { toast } = useToast();
  const [plate, setPlate] = React.useState("");
  const [vehicleType, setVehicleType] = React.useState("STANDARD");

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Customer profile ready",
      description: plate
        ? `Primary vehicle ${plate.toUpperCase()} saved.`
        : "You can add a vehicle anytime from your profile.",
      variant: "success",
    });
    router.push("/customer");
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] px-4 py-10">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="primary">Customer Onboarding</Badge>
            <Badge variant="teal" dot>
              Role: CUSTOMER
            </Badge>
          </div>
          <ThemeToggle variant="icon" />
        </div>

        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Sparkles className="h-5 w-5 text-[var(--brand-primary)]" />
              Welcome{session?.user?.name ? `, ${session.user.name}` : ""}
            </CardTitle>
            <CardDescription>
              Set up your default vehicle so ParkEazy can match compatible bays and gate LPR cameras.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleComplete}>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] p-3.5 text-sm">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <PhoneCall className="h-4 w-4 text-[var(--brand-teal)]" />
                  Verification Status
                </span>
                <Badge variant="teal" dot>
                  <CheckCircle2 className="h-3 w-3" /> Active Customer
                </Badge>
              </div>

              <FormField label="License Plate (Optional)" htmlFor="co-plate">
                <Input
                  id="co-plate"
                  placeholder="ONYWV46"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  leftElement={<CarFront className="h-4 w-4" />}
                />
              </FormField>

              <FormField label="Vehicle Class" htmlFor="co-type">
                <Select
                  id="co-type"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  options={[
                    { value: "STANDARD", label: "Standard Sedan / Hatchback" },
                    { value: "EV_CHARGING", label: "Electric Vehicle (EV)" },
                    { value: "SUV", label: "SUV / Crossover" },
                    { value: "COMPACT", label: "Compact" },
                    { value: "MOTORCYCLE", label: "Motorcycle" },
                  ]}
                />
              </FormField>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button type="submit" className="flex-1" size="lg">
                  Continue to Driver App
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => router.push("/customer")}
                >
                  Skip
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  );
}
