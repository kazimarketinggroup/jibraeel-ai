import { DEAL_STAGES } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PipelineVisual() {
  const cols = DEAL_STAGES.slice(0, 4);
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <div className="grid grid-cols-4 gap-3">
        {cols.map((c, ci) => (
          <div key={c.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted-foreground">{c.label}</span>
              <span className="text-[10px] text-muted-foreground">{3 - (ci % 3)}</span>
            </div>
            {Array.from({ length: 3 - (ci % 2) }).map((_, i) => (
              <div key={i} className="rounded-lg border bg-background p-2.5">
                <div className="h-1.5 w-14 rounded bg-muted" />
                <div className="mt-1.5 h-1.5 w-9 rounded bg-muted/60" />
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="h-4 w-4 rounded-full bg-secondary" />
                  <span className="text-[9px] font-semibold tabular-nums">${(ci + 1) * 12}K</span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoiceVisual() {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-soft">
      <div className="flex items-start justify-between">
        <div>
          <div className="mb-1 h-3 w-24 rounded bg-foreground/80" />
          <div className="h-2 w-16 rounded bg-muted" />
        </div>
        <div className="rounded-md bg-success/10 px-2 py-1 text-[10px] font-medium text-success">
          Paid
        </div>
      </div>
      <div className="my-5 space-y-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="h-2 w-32 rounded bg-muted" />
            <div className="h-2 w-12 rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-xs font-medium text-muted-foreground">Total</span>
        <span className="text-lg font-bold tabular-nums">$28,000</span>
      </div>
    </div>
  );
}

export function TasksVisual() {
  const rows = [
    { done: true, w: "w-40" },
    { done: false, w: "w-32" },
    { done: false, w: "w-44" },
    { done: true, w: "w-28" },
  ];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xs font-medium">In Progress</span>
        <span className="rounded-full bg-secondary px-1.5 text-[10px]">2</span>
      </div>
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl border p-3">
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded-md border",
                r.done && "border-foreground bg-foreground text-background"
              )}
            >
              {r.done && (
                <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                  <path d="M2.5 6l2.5 2.5L9.5 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <div className={cn("h-2 rounded bg-muted", r.w, r.done && "opacity-50")} />
            <span className="ml-auto h-5 w-5 rounded-full bg-secondary" />
          </div>
        ))}
      </div>
    </div>
  );
}
