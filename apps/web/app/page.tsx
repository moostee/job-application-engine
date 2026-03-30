export default function HomePage() {
  return (
    <main className="space-y-6">
      <header className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Job Application Copilot</h1>
            <p className="mt-2 text-slate-600">
              Compliant, human-in-the-loop discovery, matching, and assisted application sessions.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
            Local-only MVP
          </span>
        </div>
        <div className="mt-5 flex gap-2">
          <a
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Get started
          </a>
          <a
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-slate-200"
          >
            Dashboard
          </a>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Profile</h2>
          <p className="mt-2 text-sm text-slate-600">Upload resume variants and set preferences.</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Jobs</h2>
          <p className="mt-2 text-sm text-slate-600">Import job links/RSS and rank by fit score.</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Assisted Apply</h2>
          <p className="mt-2 text-sm text-slate-600">
            Prefill where allowed and always stop for your explicit submit approval.
          </p>
        </div>
      </section>
    </main>
  );
}

