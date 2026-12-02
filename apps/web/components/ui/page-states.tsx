"use client";

import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardPageSkeleton({
  cards = 4,
}: {
  cards?: number;
}) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="sabda-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24 rounded-md skeleton-shimmer" />
              <Skeleton className="size-9 rounded-xl skeleton-shimmer" />
            </div>
            <Skeleton className="h-8 w-28 rounded-md skeleton-shimmer" />
            <Skeleton className="h-3.5 w-36 rounded-md skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="sabda-card p-6 lg:col-span-7 space-y-4">
          <Skeleton className="h-5 w-48 rounded-md skeleton-shimmer" />
          <Skeleton className="h-64 w-full rounded-xl skeleton-shimmer" />
        </div>
        <div className="sabda-card p-6 lg:col-span-5 space-y-4">
          <Skeleton className="h-5 w-40 rounded-md skeleton-shimmer" />
          <Skeleton className="h-64 w-full rounded-xl skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="sabda-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#EEF3FC] text-[#1D5FFF]">
        <Inbox className="size-6" />
      </div>
      <h3 className="font-heading text-base font-semibold text-[#0B1F4B]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#64708A]">{description}</p>
      {actionLabel && onAction && (
        <Button
          variant="outline"
          size="sm"
          onClick={onAction}
          className="mt-4 rounded-[10px]"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorStateCard({
  title,
  description,
  onRetry,
  retryLabel = "Coba Lagi",
}: {
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-white text-[#DC2626] shadow-xs">
        <AlertTriangle className="size-6" />
      </div>
      <h3 className="font-heading text-base font-semibold text-[#0B1F4B]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64708A]">
        {description}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          className="mt-4 rounded-[10px] btn-grad"
        >
          <RefreshCw className="mr-1.5 size-4" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
