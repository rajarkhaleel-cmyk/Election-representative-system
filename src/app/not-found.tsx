import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="eyebrow">Error 404</div>
      <h1 className="font-serif text-3xl font-bold">Record not found</h1>
      <p className="text-ink-muted">The page you asked for is not part of the register.</p>
      <Link href="/" className="btn btn-primary mt-2">
        Back to the register
      </Link>
    </div>
  );
}
