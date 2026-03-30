"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, clearToken } from "../lib/api";

type JobRow = {
  id: string;
  company: string;
  title: string;
  location: string;
  apply_url: string;
  discovered_at: string;
};

export default function DashboardPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [importCompany, setImportCompany] = useState("");
  const [importTitle, setImportTitle] = useState("");
  const [importLocation, setImportLocation] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [sourceKey, setSourceKey] = useState("manual");

  const header = useMemo(
    () => (
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-slate-600">
            Import jobs, compute fit scores, generate drafts, and start assisted sessions (always stops for approval).
          </p>
        </div>
        <button
          className="rounded-xl bg-white px-3 py-2 text-sm font-medium ring-1 ring-slate-200"
          onClick={() => {
            clearToken();
            window.location.href = "/login";
          }}
        >
          Logout
        </button>
      </div>
    ),
    [],
  );

  async function refresh() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: JobRow[] }>("/jobs?limit=50");
      setJobs(res.items);
    } catch (e: any) {
      setError(e?.message ?? "Failed");
      if ((e?.message ?? "").includes("401")) {
        clearToken();
        window.location.href = "/login";
      }
    } finally {
      setBusy(false);
    }
  }

  async function ensureManualSource() {
    const sources = await apiFetch<{ items: any[] }>("/sources");
    if (sources.items.some((s) => s.key === "manual")) return;
    const created = await apiFetch<any>("/sources", {
      method: "POST",
      body: JSON.stringify({ key: "manual", name: "Manual links", type: "MANUAL_LINK" }),
    });
    await apiFetch(`/sources/${created.id}/policy`, {
      method: "PUT",
      body: JSON.stringify({
        discoveryMode: "MANUAL_LINK",
        assistedMode: "ALLOWED_PREFILL",
        submissionMode: "MANUAL_ONLY",
        notes: "User-supplied links only",
      }),
    });
  }

  async function importJob() {
    setBusy(true);
    setError(null);
    try {
      await ensureManualSource();
      await apiFetch("/jobs/import", {
        method: "POST",
        body: JSON.stringify({
          sourceKey,
          company: importCompany,
          title: importTitle,
          location: importLocation,
          applyUrl: importUrl,
        }),
      });
      setImportCompany("");
      setImportTitle("");
      setImportLocation("");
      setImportUrl("");
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="space-y-6">
      <header className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">{header}</header>

      {error ? (
        <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">{error}</div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold">Quick import (manual link)</h2>
          <div className="mt-3 grid gap-3">
            <input
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Company"
              value={importCompany}
              onChange={(e) => setImportCompany(e.target.value)}
            />
            <input
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Title"
              value={importTitle}
              onChange={(e) => setImportTitle(e.target.value)}
            />
            <input
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Location (optional)"
              value={importLocation}
              onChange={(e) => setImportLocation(e.target.value)}
            />
            <input
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Apply URL"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
            />
            <button
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              disabled={busy || !importCompany || !importTitle || !importUrl}
              onClick={importJob}
            >
              Import
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold">Next steps</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              Create a profile via the API: <code className="text-xs">POST /profiles</code>
            </li>
            <li>
              Compute fit: <code className="text-xs">POST /jobs/:id/match</code>
            </li>
            <li>
              Generate drafts: <code className="text-xs">POST /jobs/:id/assets/generate</code>
            </li>
            <li>
              Create application and start session (mock site adapter later): <code className="text-xs">POST /applications</code>{" "}
              → <code className="text-xs">POST /applications/:id/sessions</code>
            </li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold">Recent jobs</h2>
          <button
            className="rounded-xl bg-white px-3 py-2 text-sm font-medium ring-1 ring-slate-200 disabled:opacity-50"
            disabled={busy}
            onClick={refresh}
          >
            Refresh
          </button>
        </div>
        <div className="mt-4 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Company</th>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Apply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="py-3 pr-4 font-medium">{j.company}</td>
                  <td className="py-3 pr-4">{j.title}</td>
                  <td className="py-3 pr-4 text-slate-600">{j.location}</td>
                  <td className="py-3 pr-4">
                    <a className="text-slate-900 underline" href={j.apply_url} target="_blank" rel="noreferrer">
                      open
                    </a>
                  </td>
                </tr>
              ))}
              {jobs.length === 0 ? (
                <tr>
                  <td className="py-6 text-slate-500" colSpan={4}>
                    No jobs yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

