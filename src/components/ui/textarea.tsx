import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 rounded-lg border border-field-border bg-surface px-3 py-2 text-sm text-ink transition-colors duration-150 placeholder:text-muted hover:border-ink/60",
        className,
      )}
      {...props}
    />
  );
}
