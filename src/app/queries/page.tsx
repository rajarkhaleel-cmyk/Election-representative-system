"use client";

import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { ResultTable } from "@/components/ResultTable";
import { ErrorBox, Loading } from "@/components/States";
import { Badge } from "@/components/ui";
import { errorMessage, getSupabase } from "@/lib/supabase";
import type { ProjectQuery, Row } from "@/lib/types";
import { must, useAsync } from "@/lib/useAsync";

interface Demo {
  code: string;
  label: string;
  title: string;
  concept: string;
  explanation: string;
  sql: string;
}

const DEMOS: Demo[] = [
  {
    code: "T3",
    label: "T3",
    title: "Transaction T3: insert a promise, then ROLLBACK",
    concept: "Transaction",
    explanation:
      "Counts PROMISE rows, inserts one inside a sub-transaction, counts again, then rolls back. The count returns to its starting value, showing atomicity. Nothing is saved.",
    sql: `BEGIN;
SELECT COUNT(*) FROM promise;            -- n
INSERT INTO promise (term_id, title, category, made_on, target_date, promise_source)
VALUES (1, 'Temporary promise for rollback demo', 'Other',
        CURRENT_DATE, CURRENT_DATE + 30, 'Post-election');
SELECT COUNT(*) FROM promise;            -- n + 1
ROLLBACK;
SELECT COUNT(*) FROM promise;            -- n again`,
  },
  {
    code: "TRG_TERM",
    label: "TR1",
    title: "Trigger: only one Active term per constituency",
    concept: "Trigger",
    explanation:
      "Tries to insert a second Active ELECTED_TERM for a seat that already has one. trg_one_active_term raises an error and the row is rejected.",
    sql: `INSERT INTO elected_term (rep_id, constituency_id, party_id, election_year, start_date, term_status)
VALUES (1, 1, 1, 2024, CURRENT_DATE, 'Active');
-- ERROR: Constituency 1 already has an Active elected term`,
  },
  {
    code: "TRG_ASSET",
    label: "TR2",
    title: "Trigger: family asset must belong to the declarant's family",
    concept: "Trigger",
    explanation:
      "Tries to add an ASSET_ITEM owned by a relative of a different representative. trg_asset_family_check blocks it, so one member's declaration cannot carry another person's relatives.",
    sql: `INSERT INTO asset_item (declaration_id, owner_family_id, asset_category, description, declared_value)
VALUES (1, <family_id of another representative>, 'Vehicle', 'Rollback demo vehicle', 1000000);
-- ERROR: Family member … is not a relative of the representative who filed declaration 1`,
  },
  {
    code: "CHK_PORTFOLIO",
    label: "CK1",
    title: "CHECK: a portfolio is a ministry or a committee, never both",
    concept: "CHECK constraint",
    explanation:
      "ck_portfolio_one_target requires exactly one of ministry_id and committee_id. A row with both is refused.",
    sql: `INSERT INTO portfolio_assignment (term_id, ministry_id, committee_id, role_title, start_date)
VALUES (1, 1, 1, 'Member', CURRENT_DATE);
-- ERROR: violates check constraint "ck_portfolio_one_target"`,
  },
];

interface Item {
  kind: "query" | "demo";
  code: string;
  label: string;
  title: string;
  concept: string;
  explanation: string;
  sql: string;
}

interface RunResult {
  code: string;
  rows: Row[];
  ms: number;
}

function Explorer() {
  const { data, error, loading } = useAsync(() =>
    must<ProjectQuery[]>(getSupabase().from("project_query").select("*").order("sort_order")),
  );
  const [selected, setSelected] = useState("Q1");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const queries: Item[] = (data ?? []).map((q) => ({
      kind: "query",
      code: q.query_code,
      label: q.query_code,
      title: q.title,
      concept: q.concept,
      explanation: q.explanation,
      sql: q.sql_text,
    }));
    return [
      { label: "Report queries (Q1–Q18)", items: queries.filter((q) => q.code.startsWith("Q")) },
      { label: "Transparency views", items: queries.filter((q) => q.code.startsWith("V")) },
      {
        label: "Transactions and triggers",
        items: DEMOS.map<Item>((d) => ({ kind: "demo", ...d })),
      },
    ];
  }, [data]);

  const all = groups.flatMap((g) => g.items);
  const item = all.find((i) => i.code === selected) ?? all[0];

  const select = (code: string) => {
    setSelected(code);
    setResult(null);
    setRunError(null);
  };

  const run = async () => {
    if (!item) return;
    setRunning(true);
    setRunError(null);
    const t0 = performance.now();
    try {
      const sb = getSupabase();
      let rows: Row[];
      if (item.kind === "query") {
        const { data: out, error: err } = await sb.rpc("run_project_query", { p_code: item.code });
        if (err) throw err;
        rows = (out ?? []) as Row[];
      } else {
        const { data: out, error: err } = await sb.rpc("demo_integrity", { p_code: item.code });
        if (err) throw err;
        rows = Object.entries((out ?? {}) as Record<string, unknown>).map(([key, value]) => ({
          field: key,
          value: value as unknown,
        }));
      }
      setResult({ code: item.code, rows, ms: Math.round(performance.now() - t0) });
    } catch (err) {
      setRunError(errorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <Loading label="Loading the query catalogue…" />;
  if (error) return <ErrorBox message={error} />;
  if (!item) return null;

  return (
    <>
      <PageHeader eyebrow="For evaluators" title="DBMS Query Explorer">
        Every report query, view, transaction and trigger from the project, run live against the Supabase PostgreSQL
        database. The SQL shown is exactly what the server executes; nothing typed in the browser is run.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <nav className="card h-fit overflow-hidden lg:sticky lg:top-4" aria-label="Queries">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="eyebrow border-b border-line bg-canvas px-4 py-2">{g.label}</div>
              <ul className="max-h-[420px] overflow-y-auto py-1 text-sm">
                {g.items.map((q) => (
                  <li key={q.code}>
                    <button
                      type="button"
                      onClick={() => select(q.code)}
                      className={`flex w-full gap-3 px-4 py-1.5 text-left transition-colors ${
                        q.code === item.code
                          ? "bg-brand-50 text-brand-900"
                          : "text-ink-muted hover:bg-canvas hover:text-ink"
                      }`}
                    >
                      <span className="w-10 shrink-0 font-mono text-xs leading-5 text-brand-800">{q.label}</span>
                      <span className="leading-5">{q.title.replace(/^View: /, "")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="min-w-0">
          <div className="card">
            <div className="border-b border-line px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-medium text-brand-800">{item.label}</span>
                <Badge tone="brand">{item.concept}</Badge>
              </div>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{item.explanation}</p>
            </div>
            <pre className="overflow-x-auto bg-[#1f1a2e] px-5 py-4 font-mono text-[13px] leading-relaxed text-[#ede9fe]">
              {item.sql}
            </pre>
            <div className="flex flex-wrap items-center gap-3 px-5 py-3">
              <button type="button" className="btn btn-primary" onClick={run} disabled={running}>
                {running ? "Running…" : item.kind === "demo" ? "Run demonstration" : "Run query"}
              </button>
              {result?.code === item.code && (
                <span className="text-xs text-ink-subtle">
                  <span className="font-mono">{result.rows.length}</span> row{result.rows.length === 1 ? "" : "s"} ·{" "}
                  <span className="font-mono">{result.ms} ms</span>
                </span>
              )}
            </div>
          </div>

          <div className="mt-4">
            {runError && <ErrorBox message={runError} />}
            {result?.code === item.code && (
              <div className="card">
                <ResultTable rows={result.rows} />
              </div>
            )}
            {!result && !runError && (
              <p className="px-1 text-sm text-ink-subtle">Run the query to see its result here.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function QueriesPage() {
  return (
    <AppShell>
      <Explorer />
    </AppShell>
  );
}
