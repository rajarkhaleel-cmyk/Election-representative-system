export function SetupNotice() {
  return (
    <div className="card mx-auto max-w-2xl p-6">
      <div className="eyebrow mb-2">Setup required</div>
      <h2 className="font-serif text-xl font-semibold">Connect the Supabase database</h2>
      <p className="mt-2 text-sm text-ink-muted">
        Add these two environment variables (locally in <code className="font-mono">.env.local</code>, on Vercel under
        Project Settings → Environment Variables), then reload.
      </p>
      <pre className="mt-4 overflow-x-auto rounded border border-line bg-canvas p-3 font-mono text-[13px]">
        {`NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon or publishable key>`}
      </pre>
    </div>
  );
}

export function Loading({ label = "Loading records…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-ink-subtle" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand-700" />
      {label}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded border border-bad/30 bg-bad-bg px-4 py-3 text-sm text-bad" role="alert">
      <span className="font-semibold">Could not load data.</span> {message}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-8 text-center text-sm text-ink-subtle">{children}</div>;
}
