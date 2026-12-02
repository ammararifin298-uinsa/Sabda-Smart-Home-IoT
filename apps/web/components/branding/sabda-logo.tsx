import { cn } from "@/lib/utils";

interface SabdaLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  tagline?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function SabdaLogo({
  compact = false,
  showTagline = false,
  tagline,
  size = "md",
  className,
}: SabdaLogoProps) {
  const iconSize = size === "sm" ? 30 : size === "lg" ? 42 : 36;
  const wordmarkClass =
    size === "sm"
      ? "text-base"
      : size === "lg"
        ? "text-2xl"
        : "text-xl";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#EEF4FF" />
        <path
          d="M8.5 19.2L20 9.5L31.5 19.2"
          stroke="#1D5FFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 17.5V29.2C12 30.2 12.8 31 13.8 31H26.2C27.2 31 28 30.2 28 29.2V17.5"
          stroke="#0B1F4B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Soundwave / AI voice connectivity bars inside the house */}
        <path
          d="M16 24.5V21.5"
          stroke="#06B6D4"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M20 26.5V19.5"
          stroke="#1D5FFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M24 24.5V21.5"
          stroke="#7C5CFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </svg>

      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-heading font-extrabold tracking-tight text-[#0B1F4B]",
              wordmarkClass
            )}
          >
            SABDA
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium text-[#64708A]">
              {tagline ?? "Asisten Rumah Pintar Berbasis AI dan IoT"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
