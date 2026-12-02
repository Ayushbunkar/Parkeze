"use client";

import * as React from "react";
import { Download, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ds/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegister() {
  const [isOffline, setIsOffline] = React.useState(false);
  const [updateWaiting, setUpdateWaiting] = React.useState<ServiceWorker | null>(null);
  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    setIsOffline(!navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          if (registration.waiting) {
            setUpdateWaiting(registration.waiting);
          }
          registration.addEventListener("updatefound", () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (
                installing.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setUpdateWaiting(installing);
              }
            });
          });
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const applyUpdate = () => {
    if (!updateWaiting) return;
    updateWaiting.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  const triggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 bg-[var(--warning)] px-3 py-1.5 text-xs font-semibold text-black safe-top"
        >
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline mode: live bookings, payments, and gate verification require internet.</span>
        </div>
      )}

      {updateWaiting && (
        <div className="fixed bottom-20 right-4 z-50 flex items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-[var(--text-primary)] shadow-xl safe-bottom">
          <span className="text-xs font-medium">A new ParkEazy update is ready.</span>
          <Button size="sm" onClick={applyUpdate}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Reload
          </Button>
        </div>
      )}

      {installPrompt && !isOffline && (
        <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-[var(--text-primary)] shadow-xl safe-bottom md:bottom-4">
          <span className="text-xs font-medium">Install ParkEazy App</span>
          <Button size="sm" variant="primary" onClick={triggerInstall}>
            <Download className="h-3.5 w-3.5 mr-1" />
            Install
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setInstallPrompt(null)}
            aria-label="Dismiss install prompt"
          >
            Later
          </Button>
        </div>
      )}
    </>
  );
}
