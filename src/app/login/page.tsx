"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SetupNotice } from "@/components/States";
import { groupCnic } from "@/lib/format";
import { randomCitizenName, randomCnic } from "@/lib/random-citizen";
import { saveCitizen, useCitizen } from "@/lib/session";
import { errorMessage, getSupabase, isSupabaseConfigured } from "@/lib/supabase";

const CNIC_LENGTH = 11;

interface LoginRow {
  user_id: number;
  full_name: string;
  cnic_last4: string;
  role_name: string;
  verification_status: string;
}

export default function LoginPage() {
  const router = useRouter();
  const citizen = useCitizen();
  const [cnic, setCnic] = useState("");
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (citizen) router.replace("/");
  }, [citizen, router]);

  const digits = cnic.replace(/\D/g, "");
  const cnicError =
    digits.length === 0
      ? "Enter your CNIC number."
      : digits.length !== CNIC_LENGTH
        ? `CNIC must be exactly ${CNIC_LENGTH} digits (you entered ${digits.length}).`
        : null;
  const nameTrimmed = name.trim().replace(/\s+/g, " ");
  const nameError =
    nameTrimmed.length < 3
      ? "Enter your full name (at least 3 letters)."
      : !/^[A-Za-z][A-Za-z .'-]*$/.test(nameTrimmed)
        ? "Use letters, spaces, apostrophes or hyphens only."
        : null;
  const valid = !cnicError && !nameError;

  const fillRandom = () => {
    setCnic(randomCnic());
    setName(randomCitizenName());
    setTouched(false);
    setServerError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (!valid) return;
    setSubmitting(true);
    try {
      const { data, error } = await getSupabase()
        .rpc("citizen_login", { p_cnic: digits, p_full_name: nameTrimmed })
        .single<LoginRow>();
      if (error) throw error;
      if (!data) throw new Error("The server did not return a session.");
      saveCitizen({
        userId: data.user_id,
        fullName: data.full_name,
        cnicLast4: data.cnic_last4,
        role: data.role_name,
        loggedInAt: new Date().toISOString(),
      });
      router.replace("/");
    } catch (err) {
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_520px]">
      <aside className="relative hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded bg-white font-serif text-lg font-bold text-brand-900">
            ER
          </span>
          <span className="font-serif text-lg font-semibold">Representative Register</span>
        </div>
        <div className="max-w-lg">
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand-100">
            Elected Representative Transparency System
          </div>
          <h1 className="font-serif text-[40px] font-bold leading-[1.1]">
            Who represents you, what they declared, and what they delivered.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-brand-100">
            One register for Members of the National and Provincial Assemblies: constituencies, development funds and
            projects, asset declarations, promise tracking, assembly attendance and citizen feedback.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6 text-sm">
          <div>
            <dt className="text-brand-100">Assemblies</dt>
            <dd className="mt-1 font-mono text-lg">NA · 4 PAs</dd>
          </div>
          <div>
            <dt className="text-brand-100">Report queries</dt>
            <dd className="mt-1 font-mono text-lg">18 + 10 views</dd>
          </div>
          <div>
            <dt className="text-brand-100">Access</dt>
            <dd className="mt-1 font-mono text-lg">CNIC-verified</dd>
          </div>
        </dl>
      </aside>

      <main className="flex items-center justify-center bg-canvas px-6 py-12">
        {!isSupabaseConfigured ? (
          <SetupNotice />
        ) : (
          <div className="w-full max-w-sm">
            <div className="eyebrow mb-2">Citizen sign-in</div>
            <h2 className="font-serif text-[26px] font-bold leading-tight">Enter the register</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Demo access: any {CNIC_LENGTH}-digit CNIC number and your name. Your account is created on first sign-in;
              the CNIC is stored only as a SHA-256 hash.
            </p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-5">
              <div>
                <label htmlFor="cnic" className="mb-1.5 block text-sm font-medium">
                  CNIC number
                </label>
                <input
                  id="cnic"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="12345-67890-1"
                  className="input font-mono tracking-wider"
                  value={groupCnic(cnic)}
                  onChange={(e) => setCnic(e.target.value.replace(/\D/g, "").slice(0, CNIC_LENGTH))}
                  aria-invalid={touched && !!cnicError}
                  aria-describedby="cnic-help"
                />
                <p id="cnic-help" className={`mt-1 text-xs ${touched && cnicError ? "text-bad" : "text-ink-subtle"}`}>
                  {touched && cnicError ? cnicError : `${digits.length}/${CNIC_LENGTH} digits`}
                </p>
              </div>

              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <input
                  id="name"
                  autoComplete="name"
                  placeholder="e.g. Ayesha Siddiqa Malik"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={touched && !!nameError}
                />
                {touched && nameError && <p className="mt-1 text-xs text-bad">{nameError}</p>}
              </div>

              {serverError && (
                <div className="rounded border border-bad/30 bg-bad-bg px-3 py-2 text-sm text-bad" role="alert">
                  {serverError}
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1">
                <button type="submit" className="btn btn-primary h-10 w-full" disabled={submitting}>
                  {submitting ? "Signing in…" : "Sign in"}
                </button>
                <button type="button" className="btn btn-secondary h-10 w-full" onClick={fillRandom}>
                  Fill random citizen
                </button>
              </div>
            </form>

            <p className="mt-8 border-t border-line pt-4 text-xs leading-relaxed text-ink-subtle">
              Course prototype. In production, sign-in would check the CNIC against NADRA and an administrator would mark
              the account Verified before any record opens.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
