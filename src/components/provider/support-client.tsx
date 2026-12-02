"use client";

import * as React from "react";
import { HelpCircle, Send } from "lucide-react";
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
  PageHeader,
  Textarea,
  useToast,
} from "@/components/ds";

export interface TicketRecord {
  id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export function SupportClient({
  initialTickets,
}: {
  initialTickets: TicketRecord[];
}) {
  const { toast } = useToast();
  const [tickets, setTickets] = React.useState(initialTickets);
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/v1/provider/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not submit ticket",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      setTickets((prev) => [json.data, ...prev]);
      setSubject("");
      setMessage("");
      toast({ title: "Support ticket submitted", variant: "success" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help and Support"
        description="Contact ParkEazy Partner Operations for onboarding, hardware, or settlement assistance."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Help and Support" },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card variant="elevated" className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="h-4 w-4 text-[var(--brand-primary)]" />
              Submit Support Request
            </CardTitle>
            <CardDescription>
              Our partner support team responds within 4 business hours.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Subject" htmlFor="sup-sub" required>
                <Input
                  id="sup-sub"
                  required
                  placeholder="e.g. Gate scanner integration or capacity increase"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </FormField>
              <FormField label="Details" htmlFor="sup-msg" required>
                <Textarea
                  id="sup-msg"
                  required
                  placeholder="Describe your request..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </FormField>
              <Button
                type="submit"
                isLoading={sending}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Send Ticket
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-6">
          {tickets.map((t) => (
            <Card key={t.id}>
              <CardContent className="pt-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{t.subject}</span>
                  <Badge variant="primary">{t.status}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{t.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
