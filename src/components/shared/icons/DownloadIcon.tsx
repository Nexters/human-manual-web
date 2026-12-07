import type { SVGProps } from "react";
import { cn } from "@/lib/cn";

export default function DownloadIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={cn("size-5", className)} {...props}>
      <path
        d="M10 2.5V12.5M10 12.5L6.25 8.75M10 12.5L13.75 8.75M3.125 13.75V15C3.125 16.0355 3.96447 16.875 5 16.875H15C16.0355 16.875 16.875 16.0355 16.875 15V13.75"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
