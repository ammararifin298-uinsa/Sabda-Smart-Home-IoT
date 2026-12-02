import { cn } from "@/lib/utils";

export type StatusBadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "simulasi"
  | "live";

interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const variantClasses: Record<StatusBadgeVariant, string> = {
  success: "bg-[#E6F8EC] text-[#16A34A] border-[#C3EBD0]",
  warning: "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]",
  neutral: "bg-[#F1F5F9] text-[#64708A] border-[#E4E9F2]",
  simulasi: "bg-[#F3F0FF] text-[#7C5CFF] border-[#DDD6FE]",
  live: "bg-[#ECFDF3] text-[#16A34A] border-[#BBF7D0]",
};

const dotClasses: Record<StatusBadgeVariant, string> = {
  success: "bg-[#16A34A]",
  warning: "bg-[#D97706]",
  danger: "bg-[#DC2626]",
  neutral: "bg-[#64708A]",
  simulasi: "bg-[#7C5CFF]",
  live: "bg-[#16A34A]",
};

export function StatusBadge({
  variant = "neutral",
  children,
  className,
  dot = false,
}: StatusBadgeProps) {
  const showDot = dot || variant === "live";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[10px] border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variantClasses[variant],
        className
      )}
    >
      {showDot && (
        <span className="relative flex size-2">
          {variant === "live" && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16A34A] opacity-50" />
          )}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              dotClasses[variant]
            )}
          />
        </span>
      )}
      {children}
    </span>
  );
}
