type Tone = "brand" | "ok" | "warn" | "bad" | "neutral";

const TONES: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-800 border-brand-100",
  ok: "bg-ok-bg text-ok border-ok/20",
  warn: "bg-warn-bg text-warn border-warn/20",
  bad: "bg-bad-bg text-bad border-bad/20",
  neutral: "bg-canvas text-ink-muted border-line",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  Completed: "ok",
  Resolved: "ok",
  Clean: "ok",
  Passed: "ok",
  Open: "neutral",
  Active: "ok",
  Present: "ok",
  Ongoing: "brand",
  "In Progress": "brand",
  Acknowledged: "brand",
  Planned: "neutral",
  Introduced: "neutral",
  Pending: "neutral",
  Observations: "warn",
  Delayed: "warn",
  "Temporarily Closed": "warn",
  "On Leave": "warn",
  Stalled: "bad",
  Irregularities: "bad",
  Rejected: "bad",
  Closed: "bad",
  Absent: "bad",
  Vacated: "bad",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{status}</Badge>;
}

export function Kpi({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="card px-5 py-4">
      <div className="eyebrow">{label}</div>
      <div className="mt-2 font-mono text-[26px] font-medium leading-none tracking-tight tabular">{value}</div>
      {note && <div className="mt-2 text-xs text-ink-subtle">{note}</div>}
    </div>
  );
}

export function Pill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
        active
          ? "border-brand-800 bg-brand-800 text-white"
          : "border-line-strong bg-surface text-ink-muted hover:border-brand-700 hover:text-brand-800"
      }`}
    >
      {children}
      {count !== undefined && (
        <span className={`font-mono text-[11px] ${active ? "text-brand-100" : "text-ink-subtle"}`}>{count}</span>
      )}
    </button>
  );
}

export function Section({
  title,
  description,
  children,
  aside,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-subtle">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Horizontal bar: share of a maximum, purple fill. */
export function Bar({ value, max, tone = "brand" }: { value: number; max: number; tone?: "brand" | "muted" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-sm bg-brand-50">
      <div
        className={`h-full ${tone === "brand" ? "bg-brand-700" : "bg-line-strong"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
