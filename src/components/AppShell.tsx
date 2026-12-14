"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { clearCitizen, useCitizen } from "@/lib/session";
import { maskCnic } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase";
import { SetupNotice } from "./States";

const NAV = [
  { href: "/", label: "Register" },
  { href: "/queries", label: "Query Explorer" },
  { href: "/feedback", label: "Citizen Feedback" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const citizen = useCitizen();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (citizen === null) router.replace("/login");
  }, [citizen, router]);

  if (!citizen) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-subtle">
        Checking your session…
      </div>
    );
  }

  const switchUser = () => {
    clearCitizen();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen">
      <div className="h-1 bg-brand-800" />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-3">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded bg-brand-800 font-serif text-lg font-bold text-white">
              ER
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-[17px] font-semibold">Representative Register</span>
              <span className="block text-xs text-ink-subtle">MNAs · MPAs · Development funds</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-sm" aria-label="Main">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/representatives")
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded px-3 py-1.5 font-medium transition-colors ${
                    active ? "bg-brand-50 text-brand-800" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{citizen.fullName}</div>
              <div className="font-mono text-xs text-ink-subtle">CNIC {maskCnic(citizen.cnicLast4)}</div>
            </div>
            <button type="button" onClick={switchUser} className="btn btn-secondary h-8 px-3 text-[13px]">
              Switch user
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {isSupabaseConfigured ? children : <SetupNotice />}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-5 py-5 text-xs text-ink-subtle">
          <span>Elected Representative Transparency System · DBMS course project, Bahria University Islamabad</span>
          <span>All names, parties and figures are fictional sample data.</span>
        </div>
      </footer>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div className="max-w-3xl">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="font-serif text-[30px] font-bold leading-tight tracking-tight">{title}</h1>
        {children && <div className="mt-2 text-ink-muted">{children}</div>}
      </div>
      {actions}
    </div>
  );
}
