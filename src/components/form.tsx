import { useId, type ReactElement, type ReactNode, cloneElement } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

// A label tied to the single form control passed as its child.
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: ReactElement<{ id?: string }>;
}) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, { id })}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "good" | "wait" | "bad" | "plain";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "good" && "bg-success-soft text-success",
        tone === "wait" && "bg-accent text-accent-foreground",
        tone === "bad" && "bg-destructive/10 text-destructive",
        tone === "plain" && "bg-secondary text-secondary-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function when(iso: string) {
  return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}
