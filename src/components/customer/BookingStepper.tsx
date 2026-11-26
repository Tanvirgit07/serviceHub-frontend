import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const BOOKING_STEPS = ["Details", "Review", "Payment", "Done"] as const;

export function BookingStepper({ current }: { current: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="flex w-full items-center" aria-label="Booking progress">
      {BOOKING_STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className={cn("flex items-center", i < BOOKING_STEPS.length - 1 && "flex-1")}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                  done && "border-emerald-500 bg-emerald-500 text-white",
                  active && "border-primary bg-primary text-primary-foreground",
                  !done && !active && "border-border bg-background text-muted-foreground"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn("hidden text-xs font-semibold sm:inline", active ? "text-foreground" : "text-muted-foreground")}>{label}</span>
            </div>
            {i < BOOKING_STEPS.length - 1 && (
              <div className={cn("mx-3 h-px flex-1", done ? "bg-emerald-500" : "bg-border")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
