"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#16A34A]" />,
        info: <InfoIcon className="size-4 text-[#1D5FFF]" />,
        warning: <TriangleAlertIcon className="size-4 text-[#D97706]" />,
        error: <OctagonXIcon className="size-4 text-[#DC2626]" />,
        loading: <Loader2Icon className="size-4 animate-spin text-[#1D5FFF]" />,
      }}
      style={
        {
          "--normal-bg": "#FFFFFF",
          "--normal-text": "#0B1F4B",
          "--normal-border": "#E4E9F2",
          "--border-radius": "12px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "cn-toast border border-[#E4E9F2] bg-white text-[#0B1F4B] shadow-md",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
