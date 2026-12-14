"use client";

import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Empty, ErrorBox, Loading } from "@/components/States";
import { Pill, Section, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useCitizen } from "@/lib/session";
import { errorMessage, getSupabase } from "@/lib/supabase";
import type { IssuePublic, RepresentativePublic } from "@/lib/types";
import { must, useAsync } from "@/lib/useAsync";

const CATEGORIES = ["Water", "Roads", "Electricity", "Gas", "Health", "Education", "Sanitation", "Security", "Other"];
const STATUS_FILTERS = ["All", "Open", "Acknowledged", "Resolved", "Rejected"] as const;

interface Response {
  response_id: number;
  issue_id: number;
  response_text: string;
  responded_on: string;
}

async function loadFeedback() {
  const sb = getSupabase();
  const [issues, responses, reps] = await Promise.all([
    must<IssuePublic[]>(sb.from("v_issues_public").select("*").order("submitted_on", { ascending: false })),
    must<Response[]>(
      sb.from("issue_response").select("response_id, issue_id, response_text, responded_on").order("responded_on"),
    ),
    must<Pick<RepresentativePublic, "term_id" | "full_name" | "constituency_code" | "member_type">[]>(
      sb.from("v_representative_public").select("term_id, full_name, constituency_code, member_type").order("constituency_code"),
    ),
  ]);
  return { issues, responses, reps };
}

function Feedback() {
  const citizen = useCitizen();
  const { data, error, loading, reload } = useAsync(loadFeedback);
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [termId, setTermId] = useState("");
  const [category, setCategory] = useState("Water");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<number | null>(null);

  const responsesByIssue = useMemo(() => {
    const m = new Map<number, Response[]>();
    data?.responses.forEach((r) => m.set(r.issue_id, [...(m.get(r.issue_id) ?? []), r]));
    return m;
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data || !citizen) return null;

  const issues = data.issues.filter((i) => status === "All" || i.issue_status === status);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!termId) return setFormError("Choose the representative the issue is about.");
    if (title.trim().length < 5) return setFormError("Give the issue a short title (at least 5 characters).");
    setSubmitting(true);
    try {
      const { data: id, error: err } = await getSupabase().rpc("submit_issue", {
        p_user_id: citizen.userId,
        p_term_id: Number(termId),
        p_category: category,
        p_title: title.trim(),
        p_description: description.trim(),
      });
      if (err) throw err;
      setSubmitted(Number(id));
      setTitle("");
      setDescription("");
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Citizen voice" title="Constituency issues">
        Issues reported by verified citizens and the replies from representatives&apos; offices. The identity of the
        person who reported an issue is never shown.
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <Section
          title="Reported issues"
          aside={
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((s) => (
                <Pill
                  key={s}
                  active={status === s}
                  onClick={() => setStatus(s)}
                  count={s === "All" ? data.issues.length : data.issues.filter((i) => i.issue_status === s).length}
                >
                  {s}
                </Pill>
              ))}
            </div>
          }
        >
          <div className="card divide-y divide-line">
            {issues.map((i) => (
              <article key={i.issue_id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-ink-subtle">
                      <span className="font-mono text-brand-800">{i.constituency_code}</span> · {i.representative} ·{" "}
                      {i.category} · {formatDate(i.submitted_on)}
                    </div>
                    <h3 className="mt-0.5 font-medium">{i.title}</h3>
                  </div>
                  <StatusBadge status={i.issue_status} />
                </div>
                {i.description && <p className="mt-1.5 text-sm text-ink-muted">{i.description}</p>}
                {(responsesByIssue.get(i.issue_id) ?? []).map((r) => (
                  <div key={r.response_id} className="mt-3 border-l-2 border-brand-700 bg-brand-50 px-3 py-2 text-sm">
                    <div className="eyebrow mb-0.5 text-brand-800">Office reply · {formatDate(r.responded_on)}</div>
                    {r.response_text}
                  </div>
                ))}
              </article>
            ))}
            {issues.length === 0 && <Empty>No issues with this status.</Empty>}
          </div>
        </Section>

        <aside>
          <Section title="Report an issue" description={`Filed as ${citizen.fullName}`}>
            <form onSubmit={submit} className="card space-y-4 p-5">
              <div>
                <label htmlFor="rep" className="mb-1.5 block text-sm font-medium">
                  Representative
                </label>
                <select id="rep" className="input" value={termId} onChange={(e) => setTermId(e.target.value)}>
                  <option value="">Select a member…</option>
                  {data.reps.map((r) => (
                    <option key={r.term_id} value={r.term_id}>
                      {r.constituency_code} · {r.full_name} ({r.member_type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cat" className="mb-1.5 block text-sm font-medium">
                  Category
                </label>
                <select id="cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="title" className="mb-1.5 block text-sm font-medium">
                  Title
                </label>
                <input
                  id="title"
                  className="input"
                  maxLength={150}
                  placeholder="e.g. Broken water line on Main Bazaar"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="desc" className="mb-1.5 block text-sm font-medium">
                  Details <span className="font-normal text-ink-subtle">(optional)</span>
                </label>
                <textarea
                  id="desc"
                  rows={4}
                  className="input h-auto py-2"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              {formError && <p className="text-sm text-bad">{formError}</p>}
              {submitted !== null && !formError && (
                <p className="rounded border border-ok/20 bg-ok-bg px-3 py-2 text-sm text-ok">
                  Issue <span className="font-mono">#{submitted}</span> filed. It now appears in the list as Open.
                </p>
              )}
              <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit issue"}
              </button>
            </form>
          </Section>
        </aside>
      </div>
    </>
  );
}

export default function FeedbackPage() {
  return (
    <AppShell>
      <Feedback />
    </AppShell>
  );
}
