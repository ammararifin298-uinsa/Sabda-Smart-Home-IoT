"use client";

import { useDeviceState } from "@/hooks/use-device-state";
import { StatusBadge } from "@/components/ui/status-badge";

export function DataModeBadge({ className }: { className?: string }) {
  const { isSimulated, backendConnected } = useDeviceState();

  if (!isSimulated && backendConnected) {
    return (
      <StatusBadge variant="live" className={className}>
        Mode Live (ESP32 V1)
      </StatusBadge>
    );
  }

  return (
    <StatusBadge variant="simulasi" className={className}>
      Mode Demo (Simulasi)
    </StatusBadge>
  );
}
