"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Empty, ErrorBox, Loading } from "@/components/States";
import { Badge, Bar, Kpi, Section, StatusBadge } from "@/components/ui";
import { formatDate, formatNumber, formatPKR, formatPKRShort } from "@/lib/format";
import { useCitizen } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { must, useAsync } from "@/lib/useAsync";

interface Representative {
  rep_id: number;
  full_name: string;
  gender: string;
  birth_year: number | null;
  biography: string | null;
  qualification: {
    qualification_id: number;
    degree_level: string;
    field_of_study: string | null;
    institution: string | null;
    year_completed: number | null;
    profession: string | null;
  }[];
  family_member: { family_id: number; relationship: string; full_name: string; is_dependent: boolean; occupation: string | null }[];
}

interface Term {
  term_id: number;
  election_year: number;
  start_date: string;
  end_date: string | null;
  term_status: string;
  political_party: { party_name: string; abbreviation: string };
  constituency: {
    constituency_code: string;
    constituency_name: string;
    seat_type: string;
    district: { district_name: string; province: { province_name: string } };
    assembly: { assembly_type: string; assembly_name: string; assembly_term_no: number };
  };
  portfolio_assignment: {
    assignment_id: number;
    role_title: string;
    start_date: string;
    end_date: string | null;
    ministry: { ministry_name: string } | null;
    committee: { committee_name: string } | null;
  }[];
  office: {
    office_id: number;
    office_type: string;
    address_line: string;
    public_phone: string | null;
    operational_status: string;
    office_hours: { hours_id: number; day_of_week: string; open_time: string; close_time: string }[];
  }[];
  asset_declaration: {
    declaration_id: number;
    declaration_type: string;
    declaration_date: string;
    fiscal_year: number;
    filed_with: string;
    asset_item: {
      item_id: number;
      asset_category: string;
      description: string;
      declared_value: number;
      family_member: { full_name: string; relationship: string } | null;
      district: { district_name: string } | null;
    }[];
    income_record: { income_id: number; income_source: string; annual_amount: number; tax_paid: number }[];
  }[];
  business_affiliation: {
    affiliation_id: number;
    entity_name: string;
    sector: string;
    role_held: string;
    ownership_percent: number | null;
    family_member: { full_name: string; relationship: string } | null;
    ministry: { ministry_name: string } | null;
  }[];
  project: {
    project_id: number;
    title: string;
    sector: string;
    budget_amount: number;
    amount_utilized: number;
    funding_source: string;
    start_date: string;
    planned_end_date: string;
    actual_end_date: string | null;
    project_status: string;
    project_audit: { audit_id: number; audit_date: string; auditing_body: string; audit_status: string; remarks: string | null }[];
  }[];
  promise: {
    promise_id: number;
    title: string;
    category: string;
    made_on: string;
    target_date: string;
    promise_source: string;
    promise_update: { update_id: number; status: string; update_date: string; progress_percent: number; note: string | null }[];
  }[];
  attendance: { attendance_status: string; sitting: { sitting_date: string } }[];
  bill_sponsorship: { sponsor_role: string; bill: { bill_id: number; bill_title: string; bill_status: string; introduced_on: string } }[];
}

// Every embed names its foreign key (table!fk_name) because PostgREST would otherwise see
// several paths between some tables (e.g. elected_term -> project directly and via promise).
const TERM_SELECT = `
  term_id, election_year, start_date, end_date, term_status,
  political_party!elected_term_party_id_fkey ( party_name, abbreviation ),
  constituency!elected_term_constituency_id_fkey ( constituency_code, constituency_name, seat_type,
    district!constituency_district_id_fkey ( district_name, province!district_province_id_fkey ( province_name ) ),
    assembly!constituency_assembly_id_fkey ( assembly_type, assembly_name, assembly_term_no ) ),
  portfolio_assignment!portfolio_assignment_term_id_fkey ( assignment_id, role_title, start_date, end_date,
    ministry!portfolio_assignment_ministry_id_fkey ( ministry_name ),
    committee!portfolio_assignment_committee_id_fkey ( committee_name ) ),
  office!office_term_id_fkey ( office_id, office_type, address_line, public_phone, operational_status,
    office_hours!office_hours_office_id_fkey ( hours_id, day_of_week, open_time, close_time ) ),
  asset_declaration!asset_declaration_term_id_fkey ( declaration_id, declaration_type, declaration_date, fiscal_year, filed_with,
    asset_item!asset_item_declaration_id_fkey ( item_id, asset_category, description, declared_value,
      family_member!asset_item_owner_family_id_fkey ( full_name, relationship ),
      district!asset_item_location_district_id_fkey ( district_name ) ),
    income_record!income_record_declaration_id_fkey ( income_id, income_source, annual_amount, tax_paid ) ),
  business_affiliation!business_affiliation_term_id_fkey ( affiliation_id, entity_name, sector, role_held, ownership_percent,
    family_member!business_affiliation_family_id_fkey ( full_name, relationship ),
    ministry!business_affiliation_related_ministry_id_fkey ( ministry_name ) ),
  project!project_term_id_fkey ( project_id, title, sector, budget_amount, amount_utilized, funding_source, start_date,
    planned_end_date, actual_end_date, project_status,
    project_audit!project_audit_project_id_fkey ( audit_id, audit_date, auditing_body, audit_status, remarks ) ),
  promise!promise_term_id_fkey ( promise_id, title, category, made_on, target_date, promise_source,
    promise_update!promise_update_promise_id_fkey ( update_id, status, update_date, progress_percent, note ) ),
  attendance!attendance_term_id_fkey ( attendance_status, sitting!attendance_sitting_id_fkey ( sitting_date ) ),
  bill_sponsorship!bill_sponsorship_term_id_fkey ( sponsor_role,
    bill!bill_sponsorship_bill_id_fkey ( bill_id, bill_title, bill_status, introduced_on ) )
`;

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

async function loadProfile(repId: number) {
  const sb = getSupabase();
  const [reps, terms] = await Promise.all([
    must<Representative[]>(
      sb
        .from("representative")
        .select(
          "rep_id, full_name, gender, birth_year, biography, qualification!qualification_rep_id_fkey ( qualification_id, degree_level, field_of_study, institution, year_completed, profession ), family_member!family_member_rep_id_fkey ( family_id, relationship, full_name, is_dependent, occupation )",
        )
        .eq("rep_id", repId),
    ),
    must<Term[]>(
      sb.from("elected_term").select(TERM_SELECT).eq("rep_id", repId).order("start_date", { ascending: false }),
    ),
  ]);
  return { rep: reps[0] ?? null, term: terms[0] ?? null };
}

function totalAssets(items: { declared_value: number }[]) {
  return items.reduce((s, i) => s + Number(i.declared_value), 0);
}

function Profile({ repId }: { repId: number }) {
  const citizen = useCitizen();
  const { data, error, loading } = useAsync(() => loadProfile(repId), [repId]);

  useEffect(() => {
    if (citizen && data?.rep) {
      getSupabase()
        .rpc("log_access", { p_user_id: citizen.userId, p_entity: "REPRESENTATIVE", p_record_id: repId })
        .then(() => undefined);
    }
  }, [citizen, data, repId]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data?.rep || !data.term) return <Empty>No representative with this ID.</Empty>;

  const { rep, term } = data;
  const c = term.constituency;
  const memberType = c.assembly.assembly_type === "NA" ? "MNA" : "MPA";
  const declarations = [...term.asset_declaration].sort((a, b) => a.fiscal_year - b.fiscal_year);
  const baseline = declarations.find((d) => d.declaration_type === "Baseline");
  const latest = [...declarations].reverse().find((d) => d.declaration_type !== "Baseline");
  const baseTotal = baseline ? totalAssets(baseline.asset_item) : 0;
  const latestTotal = latest ? totalAssets(latest.asset_item) : null;
  const growth = latestTotal !== null && baseTotal > 0 ? (100 * (latestTotal - baseTotal)) / baseTotal : null;
  const present = term.attendance.filter((a) => a.attendance_status === "Present").length;
  const attendancePct = term.attendance.length ? (100 * present) / term.attendance.length : null;
  const allocated = term.project.reduce((s, p) => s + Number(p.budget_amount), 0);
  const utilized = term.project.reduce((s, p) => s + Number(p.amount_utilized), 0);
  const promises = term.promise.map((p) => {
    const updates = [...p.promise_update].sort((a, b) => b.update_id - a.update_id);
    return { ...p, latest: updates[0], history: updates };
  });
  const kept = promises.filter((p) => p.latest?.status === "Completed").length;
  const shownDeclaration = latest ?? baseline;

  return (
    <>
      <nav className="mb-4 text-sm text-ink-subtle">
        <Link href="/" className="hover:text-brand-800">
          Register
        </Link>{" "}
        / <span className="font-mono">{c.constituency_code}</span>
      </nav>

      <header className="mb-8 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{memberType}</Badge>
          <StatusBadge status={term.term_status} />
          <span className="font-mono text-sm text-brand-800">{c.constituency_code}</span>
          <span className="text-sm text-ink-subtle">
            {c.constituency_name} · {c.district.district_name}, {c.district.province.province_name}
          </span>
        </div>
        <h1 className="mt-3 font-serif text-[34px] font-bold leading-tight tracking-tight">{rep.full_name}</h1>
        <p className="mt-1 text-ink-muted">
          {term.political_party.party_name} ({term.political_party.abbreviation}) · {c.assembly.assembly_name},{" "}
          {c.assembly.assembly_term_no}th term · in office since {formatDate(term.start_date)}
          {term.end_date ? ` until ${formatDate(term.end_date)}` : ""}
        </p>
        {rep.biography && <p className="mt-3 max-w-3xl text-[15px]">{rep.biography}</p>}
      </header>

      <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Declared assets"
          value={formatPKRShort(latestTotal ?? baseTotal)}
          note={
            growth === null
              ? "Only the baseline declaration is on file"
              : `${growth >= 0 ? "+" : ""}${formatNumber(growth, 1)}% since baseline (${formatPKRShort(baseTotal)})`
          }
        />
        <Kpi
          label="Funds utilized"
          value={formatPKRShort(utilized)}
          note={`of ${formatPKRShort(allocated)} across ${term.project.length} projects`}
        />
        <Kpi
          label="Attendance"
          value={attendancePct === null ? "—" : `${formatNumber(attendancePct, 1)}%`}
          note={`${present} of ${term.attendance.length} sittings present`}
        />
        <Kpi label="Promises kept" value={`${kept}/${promises.length}`} note="latest status Completed" />
      </div>

      <div className="grid gap-x-8 lg:grid-cols-[1fr_360px]">
        <div>
          <Section title="Development projects" description="Budget, spending and audit findings">
            <div className="card overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th className="num">Budget</th>
                    <th className="w-36">Utilized</th>
                    <th>Audit</th>
                  </tr>
                </thead>
                <tbody>
                  {term.project.map((p) => {
                    const audit = [...p.project_audit].sort((a, b) => b.audit_date.localeCompare(a.audit_date))[0];
                    return (
                      <tr key={p.project_id}>
                        <td>
                          <div className="font-medium">{p.title}</div>
                          <div className="text-xs text-ink-subtle">
                            {p.sector} · {p.funding_source} · {formatDate(p.start_date)} →{" "}
                            {formatDate(p.actual_end_date ?? p.planned_end_date)}
                            {p.actual_end_date ? "" : " (planned)"}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={p.project_status} />
                        </td>
                        <td className="num">{formatPKRShort(p.budget_amount)}</td>
                        <td>
                          <Bar value={Number(p.amount_utilized)} max={Number(p.budget_amount)} />
                          <div className="mt-1 font-mono text-xs text-ink-subtle">{formatPKRShort(p.amount_utilized)}</div>
                        </td>
                        <td>
                          {audit ? (
                            <div title={audit.remarks ?? undefined}>
                              <StatusBadge status={audit.audit_status} />
                              <div className="mt-1 text-xs text-ink-subtle">{audit.auditing_body}</div>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-subtle">Not audited</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {term.project.length === 0 && <Empty>No projects recorded.</Empty>}
            </div>
          </Section>

          <Section title="Promise tracker" description="Current status is the latest dated update">
            <div className="card divide-y divide-line">
              {promises.map((p) => (
                <div key={p.promise_id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-medium">{p.title}</div>
                      <div className="text-xs text-ink-subtle">
                        {p.category} · {p.promise_source} · promised by {formatDate(p.target_date)}
                        {p.latest?.status !== "Completed" && new Date(p.target_date) < new Date() && (
                          <span className="ml-1 font-semibold text-bad">· overdue</span>
                        )}
                      </div>
                    </div>
                    {p.latest && <StatusBadge status={p.latest.status} />}
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <Bar value={p.latest?.progress_percent ?? 0} max={100} />
                    <span className="w-10 text-right font-mono text-xs">{p.latest?.progress_percent ?? 0}%</span>
                  </div>
                  {p.latest?.note && <p className="mt-1.5 text-xs text-ink-muted">{p.latest.note}</p>}
                </div>
              ))}
              {promises.length === 0 && <Empty>No promises recorded.</Empty>}
            </div>
          </Section>

          <Section
            title="Asset declaration"
            description={
              shownDeclaration
                ? `${shownDeclaration.declaration_type} declaration, fiscal year ${shownDeclaration.fiscal_year}, filed with ${shownDeclaration.filed_with} on ${formatDate(shownDeclaration.declaration_date)}`
                : undefined
            }
          >
            {shownDeclaration ? (
              <div className="card overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Owner</th>
                      <th>Location</th>
                      <th className="num">Declared value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownDeclaration.asset_item.map((a) => (
                      <tr key={a.item_id}>
                        <td>{a.asset_category}</td>
                        <td>{a.description}</td>
                        <td>
                          {a.family_member ? (
                            <>
                              {a.family_member.full_name}{" "}
                              <span className="text-xs text-ink-subtle">({a.family_member.relationship})</span>
                            </>
                          ) : (
                            <span className="text-ink-subtle">Self</span>
                          )}
                        </td>
                        <td className="text-ink-muted">{a.district?.district_name ?? "—"}</td>
                        <td className="num">{formatPKR(a.declared_value)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={4} className="font-semibold">
                        Total
                      </td>
                      <td className="num font-semibold">{formatPKR(totalAssets(shownDeclaration.asset_item))}</td>
                    </tr>
                  </tbody>
                </table>
                {shownDeclaration.income_record.length > 0 && (
                  <div className="border-t border-line px-4 py-3 text-sm">
                    <div className="eyebrow mb-1.5">Declared income</div>
                    <ul className="space-y-1">
                      {shownDeclaration.income_record.map((i) => (
                        <li key={i.income_id} className="flex justify-between gap-4">
                          <span>{i.income_source}</span>
                          <span className="font-mono text-ink-muted">
                            {formatPKR(i.annual_amount)} <span className="text-xs">· tax {formatPKR(i.tax_paid)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <Empty>No declaration filed.</Empty>
            )}
          </Section>
        </div>

        <aside>
          <Section title="Offices and visiting hours">
            <div className="card divide-y divide-line">
              {term.office.map((o) => (
                <div key={o.office_id} className="px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow">{o.office_type} office</span>
                    <StatusBadge status={o.operational_status} />
                  </div>
                  <div className="mt-1">{o.address_line}</div>
                  {o.public_phone && <div className="font-mono text-xs text-ink-muted">{o.public_phone}</div>}
                  {o.office_hours.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-xs">
                      {[...o.office_hours]
                        .sort((a, b) => DAY_ORDER.indexOf(a.day_of_week) - DAY_ORDER.indexOf(b.day_of_week))
                        .map((h) => (
                          <li key={h.hours_id} className="flex justify-between">
                            <span className="text-ink-muted">{h.day_of_week}</span>
                            <span className="font-mono">
                              {h.open_time.slice(0, 5)}–{h.close_time.slice(0, 5)}
                            </span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Portfolios">
            <div className="card divide-y divide-line text-sm">
              {term.portfolio_assignment.map((p) => (
                <div key={p.assignment_id} className="px-4 py-3">
                  <div className="font-medium">{p.ministry?.ministry_name ?? p.committee?.committee_name}</div>
                  <div className="text-xs text-ink-subtle">
                    {p.role_title} · {formatDate(p.start_date)} – {p.end_date ? formatDate(p.end_date) : "present"}
                  </div>
                </div>
              ))}
              {term.portfolio_assignment.length === 0 && <Empty>No ministry or committee role.</Empty>}
            </div>
          </Section>

          <Section title="Business interests" description="Declared conflict-of-interest links">
            <div className="card divide-y divide-line text-sm">
              {term.business_affiliation.map((b) => (
                <div key={b.affiliation_id} className="px-4 py-3">
                  <div className="font-medium">{b.entity_name}</div>
                  <div className="text-xs text-ink-subtle">
                    {b.sector} · {b.role_held}
                    {b.ownership_percent !== null ? ` · ${formatNumber(b.ownership_percent, 0)}%` : ""} ·{" "}
                    {b.family_member ? `${b.family_member.full_name} (${b.family_member.relationship})` : "Self"}
                  </div>
                  {b.ministry && (
                    <div className="mt-1 text-xs text-warn">May conflict with: {b.ministry.ministry_name}</div>
                  )}
                </div>
              ))}
              {term.business_affiliation.length === 0 && <Empty>None declared.</Empty>}
            </div>
          </Section>

          <Section title="Bills sponsored">
            <div className="card divide-y divide-line text-sm">
              {term.bill_sponsorship.map((s) => (
                <div key={s.bill.bill_id} className="px-4 py-3">
                  <div className="font-medium">{s.bill.bill_title}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-ink-subtle">
                    <StatusBadge status={s.bill.bill_status} /> {s.sponsor_role} · {formatDate(s.bill.introduced_on)}
                  </div>
                </div>
              ))}
              {term.bill_sponsorship.length === 0 && <Empty>No bills sponsored.</Empty>}
            </div>
          </Section>

          <Section title="Profile">
            <div className="card divide-y divide-line text-sm">
              <div className="px-4 py-3">
                <div className="eyebrow mb-1">Education</div>
                <ul className="space-y-1">
                  {rep.qualification.map((q) => (
                    <li key={q.qualification_id}>
                      {q.degree_level}, {q.field_of_study}{" "}
                      <span className="text-xs text-ink-subtle">
                        {q.institution} · {q.year_completed}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="px-4 py-3">
                <div className="eyebrow mb-1">Declared family</div>
                <ul className="space-y-1">
                  {rep.family_member.map((f) => (
                    <li key={f.family_id} className="flex justify-between gap-2">
                      <span>{f.full_name}</span>
                      <span className="text-xs text-ink-subtle">
                        {f.relationship}
                        {f.is_dependent ? " · dependent" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Section>
        </aside>
      </div>
    </>
  );
}

export default function RepresentativePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  return <AppShell>{Number.isInteger(id) && id > 0 ? <Profile repId={id} /> : <Empty>Invalid ID.</Empty>}</AppShell>;
}
