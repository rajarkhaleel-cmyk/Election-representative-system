"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Empty, ErrorBox, Loading } from "@/components/States";
import { Badge, Bar, Kpi, Pill, Section, StatusBadge } from "@/components/ui";
import { formatNumber, formatPKRShort } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";
import type {
  AttendanceSummary,
  IssuePublic,
  MemberType,
  PartySeats,
  ProjectFunds,
  ProjectRow,
  RepresentativePublic,
} from "@/lib/types";
import { must, useAsync } from "@/lib/useAsync";

interface DashboardData {
  reps: RepresentativePublic[];
  seats: PartySeats[];
  funds: ProjectFunds[];
  projects: Pick<ProjectRow, "project_id" | "project_status" | "sector" | "budget_amount" | "amount_utilized">[];
  attendance: AttendanceSummary[];
  issues: Pick<IssuePublic, "issue_id" | "issue_status">[];
}

async function loadDashboard(): Promise<DashboardData> {
  const sb = getSupabase();
  const [reps, seats, funds, projects, attendance, issues] = await Promise.all([
    must<RepresentativePublic[]>(sb.from("v_representative_public").select("*").order("constituency_code")),
    must<PartySeats[]>(sb.from("v_party_seats").select("*").order("seats", { ascending: false })),
    must<ProjectFunds[]>(sb.from("v_project_funds").select("*").order("allocated", { ascending: false })),
    must<DashboardData["projects"]>(
      sb.from("project").select("project_id, project_status, sector, budget_amount, amount_utilized"),
    ),
    must<AttendanceSummary[]>(sb.from("v_attendance_summary").select("*")),
    must<DashboardData["issues"]>(sb.from("v_issues_public").select("issue_id, issue_status")),
  ]);
  return { reps, seats, funds, projects, attendance, issues };
}

type TypeFilter = "All" | MemberType;
const STATUSES = ["Planned", "Ongoing", "Completed", "Stalled"] as const;

function codeSort(a: string, b: string) {
  const [pa, na] = a.split("-");
  const [pb, nb] = b.split("-");
  return pa === pb ? Number(na) - Number(nb) : pa.localeCompare(pb);
}

function Dashboard() {
  const { data, error, loading } = useAsync(loadDashboard);
  const [type, setType] = useState<TypeFilter>("All");
  const [province, setProvince] = useState<string>("All");
  const [party, setParty] = useState<string>("All");
  const [search, setSearch] = useState("");

  const attendanceByName = useMemo(() => {
    const m = new Map<string, AttendanceSummary>();
    data?.attendance.forEach((a) => m.set(a.full_name, a));
    return m;
  }, [data]);

  const provinces = useMemo(
    () => Array.from(new Set(data?.reps.map((r) => r.province_name) ?? [])).sort(),
    [data],
  );

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.reps
      .filter((r) => type === "All" || r.member_type === type)
      .filter((r) => province === "All" || r.province_name === province)
      .filter((r) => party === "All" || r.party_abbreviation === party)
      .filter(
        (r) =>
          !q ||
          r.full_name.toLowerCase().includes(q) ||
          r.constituency_code.toLowerCase().includes(q) ||
          r.district_name.toLowerCase().includes(q),
      )
      .sort((a, b) => codeSort(a.constituency_code, b.constituency_code));
  }, [data, type, province, party, search]);

  const funds = useMemo(
    () =>
      (data?.funds ?? [])
        .filter((f) => type === "All" || f.member_type === type)
        .filter((f) => province === "All" || f.province_name === province),
    [data, type, province],
  );

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const mnaCount = data.reps.filter((r) => r.member_type === "MNA").length;
  const mpaCount = data.reps.length - mnaCount;
  const allocated = data.projects.reduce((s, p) => s + Number(p.budget_amount), 0);
  const utilized = data.projects.reduce((s, p) => s + Number(p.amount_utilized), 0);
  const avgAttendance =
    data.attendance.reduce((s, a) => s + Number(a.attendance_percent), 0) / Math.max(1, data.attendance.length);
  const openIssues = data.issues.filter((i) => i.issue_status === "Open" || i.issue_status === "Acknowledged").length;
  const byStatus = STATUSES.map((s) => {
    const rows = data.projects.filter((p) => p.project_status === s);
    return {
      status: s,
      count: rows.length,
      budget: rows.reduce((t, p) => t + Number(p.budget_amount), 0),
    };
  });
  const maxSeats = Math.max(1, ...data.seats.map((s) => s.seats));
  const fundTotals = funds.reduce(
    (t, f) => ({ a: t.a + Number(f.allocated), u: t.u + Number(f.utilized) }),
    { a: 0, u: 0 },
  );

  return (
    <>
      <PageHeader eyebrow="Public register · 16th National Assembly and Provincial Assemblies" title="Elected representatives">
        Members currently holding a seat, the development funds allocated to their constituencies, and how much of it has
        been spent.
      </PageHeader>

      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Sitting members" value={data.reps.length} note={`${mnaCount} MNAs · ${mpaCount} MPAs`} />
        <Kpi label="Constituencies" value={new Set(data.reps.map((r) => r.constituency_code)).size} note="with an active term" />
        <Kpi label="Funds allocated" value={formatPKRShort(allocated)} note={`${data.projects.length} development projects`} />
        <Kpi
          label="Funds utilized"
          value={formatPKRShort(utilized)}
          note={`${formatNumber((100 * utilized) / Math.max(1, allocated), 1)}% of allocation`}
        />
        <Kpi label="Avg. attendance" value={`${formatNumber(avgAttendance, 1)}%`} note="across recorded sittings" />
        <Kpi label="Open citizen issues" value={openIssues} note={`${data.issues.length} reported in total`} />
      </div>

      <Section
        title="Member directory"
        description="Filter by assembly, province or party. Select a member to open the full record."
      >
        <div className="card">
          <div className="flex flex-col gap-3 border-b border-line p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow mr-1 w-16">Assembly</span>
              {(["All", "MNA", "MPA"] as TypeFilter[]).map((t) => (
                <Pill
                  key={t}
                  active={type === t}
                  onClick={() => setType(t)}
                  count={t === "All" ? data.reps.length : t === "MNA" ? mnaCount : mpaCount}
                >
                  {t === "All" ? "All members" : t === "MNA" ? "MNAs · National" : "MPAs · Provincial"}
                </Pill>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow mr-1 w-16">Province</span>
              <Pill active={province === "All"} onClick={() => setProvince("All")}>
                All
              </Pill>
              {provinces.map((p) => (
                <Pill key={p} active={province === p} onClick={() => setProvince(p)}>
                  {p}
                </Pill>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow mr-1 w-16">Find</span>
              <input
                className="input h-9 max-w-xs"
                placeholder="Name, district or code (NA-46)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search members"
              />
              <select
                className="input h-9 w-auto"
                value={party}
                onChange={(e) => setParty(e.target.value)}
                aria-label="Filter by party"
              >
                <option value="All">All parties</option>
                {data.seats.map((s) => (
                  <option key={s.abbreviation} value={s.abbreviation}>
                    {s.party_name}
                  </option>
                ))}
              </select>
              <span className="ml-auto text-xs text-ink-subtle">
                Showing <span className="font-mono">{filtered.length}</span> of{" "}
                <span className="font-mono">{data.reps.length}</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Seat</th>
                  <th>Member</th>
                  <th>Party</th>
                  <th>District · Province</th>
                  <th className="num">Attendance</th>
                  <th className="num">Since</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const att = attendanceByName.get(r.full_name);
                  return (
                    <tr key={r.term_id}>
                      <td className="whitespace-nowrap">
                        <span className="font-mono font-medium text-brand-800">{r.constituency_code}</span>
                        <div className="text-xs text-ink-subtle">{r.constituency_name}</div>
                      </td>
                      <td>
                        <Link
                          href={`/representatives/${r.rep_id}`}
                          className="font-medium underline-offset-2 hover:text-brand-800 hover:underline"
                        >
                          {r.full_name}
                        </Link>
                        <div className="mt-0.5">
                          <Badge tone={r.member_type === "MNA" ? "brand" : "neutral"}>{r.member_type}</Badge>
                        </div>
                      </td>
                      <td>
                        <span className="font-mono text-xs font-medium">{r.party_abbreviation}</span>
                        <div className="text-xs text-ink-subtle">{r.party_name}</div>
                      </td>
                      <td>
                        {r.district_name}
                        <div className="text-xs text-ink-subtle">{r.province_name}</div>
                      </td>
                      <td className="num">{att ? `${formatNumber(att.attendance_percent, 1)}%` : "—"}</td>
                      <td className="num text-ink-muted">{r.start_date.slice(0, 7)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && <Empty>No member matches these filters.</Empty>}
          </div>
        </div>
      </Section>

      <div className="grid gap-x-8 lg:grid-cols-[1fr_340px]">
        <Section
          title="Development funds by constituency"
          description={`Allocated against utilized, following the assembly and province filters above. ${formatPKRShort(
            fundTotals.u,
          )} of ${formatPKRShort(fundTotals.a)} spent.`}
        >
          <div className="card overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Constituency</th>
                  <th className="num">Projects</th>
                  <th className="num">Allocated</th>
                  <th className="num">Utilized</th>
                  <th className="w-40">Utilization</th>
                </tr>
              </thead>
              <tbody>
                {funds.map((f) => (
                  <tr key={f.constituency_code}>
                    <td>
                      <span className="font-mono font-medium text-brand-800">{f.constituency_code}</span>{" "}
                      <span className="text-ink-muted">{f.constituency_name}</span>
                    </td>
                    <td className="num">{f.projects}</td>
                    <td className="num">{formatPKRShort(f.allocated)}</td>
                    <td className="num">{formatPKRShort(f.utilized)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Bar value={Number(f.utilized)} max={Number(f.allocated)} />
                        <span className="w-12 text-right font-mono text-xs">
                          {formatNumber(f.utilization_percent, 0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {funds.length === 0 && <Empty>No projects for this selection.</Empty>}
          </div>
        </Section>

        <div>
          <Section title="Seats by party" description="Active terms, all assemblies">
            <div className="card divide-y divide-line">
              {data.seats.map((s) => (
                <div key={s.party_name} className="px-4 py-3">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span>
                      {s.party_name} <span className="font-mono text-xs text-ink-subtle">{s.abbreviation}</span>
                    </span>
                    <span className="font-mono font-medium">{s.seats}</span>
                  </div>
                  <Bar value={s.seats} max={maxSeats} />
                </div>
              ))}
            </div>
          </Section>

          <Section title="Projects by status">
            <div className="card overflow-hidden">
              <table className="data-table">
                <tbody>
                  {byStatus.map((s) => (
                    <tr key={s.status}>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="num">{s.count}</td>
                      <td className="num text-ink-muted">{formatPKRShort(s.budget)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}
