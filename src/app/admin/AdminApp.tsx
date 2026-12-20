"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatWhen, statusLabel } from "@/lib/format";
import type { SessionUser } from "@/lib/types";
import { samplePayloadForSlug } from "@/lib/webhook";
import { BrandMark } from "../BrandMark";

type Tab = "quality" | "clients" | "leads";

type Company = {
  id: string;
  name: string;
  slug: string;
  service_area: string;
  webhook_secret: string;
  webhook_path: string;
  webhook_rotated_at: string;
  user_count: number;
  lead_count: number;
  pending_count: number;
};

type QualityReport = {
  range: { from: string; to: string };
  totals: {
    leads: number;
    qualified: number;
    qualifiedRate: number;
    disqualified: number;
    disqualifiedRate: number;
    pending: number;
  };
  disqualificationReasons: { reason: string; count: number }[];
  ads: {
    campaign_name: string;
    adset_name: string;
    ad_name: string;
    ad_id: string;
    creative_hook: string;
    leads: number;
    qualified: number;
    disqualified: number;
    pending: number;
    qualifiedRate: number;
    topDisqualificationReasons: { reason: string; count: number }[];
  }[];
  clients: {
    clientId: string;
    clientName: string;
    totals: QualityReport["totals"];
    disqualificationReasons: { reason: string; count: number }[];
    ads: QualityReport["ads"];
    signals: { working: string[]; needsFixing: string[] };
    feedbackNotes: { leadId: string; name: string; status: string; notes: string; ad_name: string }[];
  }[];
};

type LeadRow = {
  id: string;
  company_name?: string;
  full_name: string;
  status: string;
  city: string;
  state: string;
  ad_name: string;
  campaign_name: string;
  submitted_at: string;
};

export function AdminApp({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("quality");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [globalSecret, setGlobalSecret] = useState("");
  const [secretSource, setSecretSource] = useState("");
  const [range, setRange] = useState("7d");
  const [clientId, setClientId] = useState("");
  const [report, setReport] = useState<QualityReport | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadClients() {
    const response = await fetch("/api/admin/clients");
    const data = (await response.json()) as {
      companies?: Company[];
      globalWebhookSecret?: string;
      globalWebhookSecretSource?: string;
      error?: string;
    };
    if (!response.ok) {
      setError(data.error || "Unable to load clients");
      return;
    }
    setCompanies(data.companies ?? []);
    setGlobalSecret(data.globalWebhookSecret ?? "");
    setSecretSource(data.globalWebhookSecretSource ?? "");
  }

  async function loadQuality() {
    const params = new URLSearchParams({ range });
    if (clientId) params.set("clientId", clientId);
    const response = await fetch(`/api/admin/quality?${params.toString()}`);
    const data = (await response.json()) as QualityReport & { error?: string };
    if (!response.ok) {
      setError(data.error || "Unable to load quality report");
      return;
    }
    setReport(data);
  }

  async function loadLeads() {
    const params = new URLSearchParams();
    if (clientId) params.set("companyId", clientId);
    const response = await fetch(`/api/leads?${params.toString()}`);
    const data = (await response.json()) as { leads?: LeadRow[]; error?: string };
    if (!response.ok) {
      setError(data.error || "Unable to load leads");
      return;
    }
    setLeads(data.leads ?? []);
  }

  useEffect(() => {
    void loadClients();
  }, []);

  useEffect(() => {
    if (tab === "quality") void loadQuality();
    if (tab === "leads") void loadLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, range, clientId]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <div className="min-h-screen pb-12">
      <header className="glass">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-4">
          <BrandMark
            kicker="Reliance Client Portal"
            title="Pay-per-lead operations"
            detail={`${user.name} · sample data · daily lead quality and company setup`}
          />
          <button className="btn btn-secondary" type="button" onClick={() => void logout()}>
            Sign out
          </button>
        </div>
      </header>

      <main id="main" className="shell mt-5 space-y-4">
        <p className="help">Choose a section. The selected button turns blue.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Admin sections">
          {(
            [
              ["quality", "Daily report"],
              ["clients", "Companies"],
              ["leads", "All leads"],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              className={`btn ${tab === key ? "btn-primary" : "btn-secondary"}`}
              type="button"
              aria-pressed={tab === key}
              onClick={() => {
                setTab(key);
                setMessage("");
                setError("");
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? <p className="text-[var(--rose)]" role="alert">{error}</p> : null}
        {message ? <p className="text-[var(--success)]" role="status">{message}</p> : null}

        {tab === "quality" ? (
          <QualityPanel
            companies={companies}
            range={range}
            clientId={clientId}
            report={report}
            onRange={setRange}
            onClient={setClientId}
          />
        ) : null}

        {tab === "clients" ? (
          <ClientsPanel
            companies={companies}
            origin={origin}
            globalSecret={globalSecret}
            secretSource={secretSource}
            onChanged={async (text) => {
              setMessage(text);
              await loadClients();
            }}
            onError={setError}
          />
        ) : null}

        {tab === "leads" ? (
          <section className="space-y-3">
            <label className="lbl" htmlFor="lead-company">
              Company
            </label>
            <select id="lead-company" className="field max-w-sm" value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">All companies</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
            {leads.map((lead) => (
              <article key={lead.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {lead.full_name} <span className="text-sm font-normal text-[var(--muted)]">· {lead.company_name}</span>
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {lead.city}, {lead.state} · {lead.campaign_name} · {lead.ad_name}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`badge badge-${lead.status}`}>{statusLabel(lead.status)}</span>
                    <p className="mt-1 text-xs text-[var(--muted)]">{formatWhen(lead.submitted_at)}</p>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : null}
      </main>
    </div>
  );
}

function QualityPanel({
  companies,
  range,
  clientId,
  report,
  onRange,
  onClient,
}: {
  companies: Company[];
  range: string;
  clientId: string;
  report: QualityReport | null;
  onRange: (value: string) => void;
  onClient: (value: string) => void;
}) {
  const maxReason = useMemo(
    () => Math.max(1, ...(report?.disqualificationReasons.map((item) => item.count) ?? [1])),
    [report],
  );

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {[
            ["today", "Today"],
            ["7d", "Last 7 days"],
            ["30d", "Last 30 days"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={`btn ${range === value ? "btn-primary" : "btn-secondary"}`}
              type="button"
              aria-pressed={range === value}
              onClick={() => onRange(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          <label className="lbl" htmlFor="report-company">
            Company
          </label>
          <select id="report-company" className="field" value={clientId} onChange={(event) => onClient(event.target.value)}>
            <option value="">All companies</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {report ? (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Metric label="Total leads" value={String(report.totals.leads)} />
            <Metric label="Good leads" value={`${report.totals.qualified} · ${report.totals.qualifiedRate}%`} />
            <Metric label="Not a good fit" value={`${report.totals.disqualified} · ${report.totals.disqualifiedRate}%`} />
            <Metric label="Still waiting" value={String(report.totals.pending)} />
            <Metric label="Dates" value={`${report.range.from} to ${report.range.to}`} />
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="card p-4">
              <h2 className="font-semibold">Top reasons leads were not a good fit</h2>
              <div className="mt-3 space-y-2">
                {report.disqualificationReasons.map((item) => (
                  <div key={item.reason}>
                    <div className="flex justify-between text-sm">
                      <span>{item.reason}</span>
                      <span>{item.count}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-[#101729]">
                      <div className="h-2 rounded-full bg-[var(--peach)]" style={{ width: `${(item.count / maxReason) * 100}%` }} />
                    </div>
                  </div>
                ))}
                {report.disqualificationReasons.length === 0 ? <p className="help">No leads were marked not a good fit in this range.</p> : null}
              </div>
            </div>
            <div className="card p-4">
              <h2 className="font-semibold">What is working and what needs a fix</h2>
              <div className="mt-3 space-y-4">
                {report.clients.map((client) => (
                  <div key={client.clientId}>
                    <p className="text-sm font-semibold text-[var(--blue-light)]">{client.clientName}</p>
                    <p className="mt-2 text-xs tracking-wide text-[var(--muted)] uppercase">Working</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                      {client.signals.working.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs tracking-wide text-[var(--muted)] uppercase">Needs fixing</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                      {client.signals.needsFixing.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold">How each ad is doing</h2>
            <div className="mt-3 space-y-3 md:hidden">
              {report.ads.map((ad) => (
                <article key={`${ad.ad_id}-${ad.ad_name}`} className="rounded-xl border border-[var(--line)] p-3">
                  <p className="font-semibold">{ad.ad_name}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{ad.creative_hook}</p>
                  <p className="mt-2 text-sm">{ad.campaign_name}</p>
                  <p className="text-sm text-[var(--body)]">{ad.adset_name}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <dt className="text-xs text-[var(--muted)]">Leads</dt>
                      <dd>{ad.leads}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--muted)]">Good leads</dt>
                      <dd>
                        {ad.qualified} · {ad.qualifiedRate}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--muted)]">Not a fit</dt>
                      <dd>{ad.disqualified}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Top reasons: {ad.topDisqualificationReasons.map((item) => `${item.reason} (${item.count})`).join(", ") || "None yet"}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-[var(--muted)]">
                  <tr>
                    <th className="py-2 pr-3">Campaign</th>
                    <th className="py-2 pr-3">Ad set</th>
                    <th className="py-2 pr-3">Ad</th>
                    <th className="py-2 pr-3">Leads</th>
                    <th className="py-2 pr-3">Good leads</th>
                    <th className="py-2 pr-3">Not a fit</th>
                    <th className="py-2">Top reasons</th>
                  </tr>
                </thead>
                <tbody>
                  {report.ads.map((ad) => (
                    <tr key={`${ad.ad_id}-${ad.ad_name}`} className="border-t border-[var(--line)]">
                      <td className="py-2 pr-3">{ad.campaign_name}</td>
                      <td className="py-2 pr-3">{ad.adset_name}</td>
                      <td className="py-2 pr-3">
                        {ad.ad_name}
                        <div className="text-xs text-[var(--muted)]">{ad.creative_hook}</div>
                      </td>
                      <td className="py-2 pr-3">{ad.leads}</td>
                      <td className="py-2 pr-3">
                        {ad.qualified} · {ad.qualifiedRate}%
                      </td>
                      <td className="py-2 pr-3">{ad.disqualified}</td>
                      <td className="py-2">
                        {ad.topDisqualificationReasons.map((item) => `${item.reason} (${item.count})`).join(", ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-semibold">Notes from installers</h2>
            <div className="mt-3 space-y-2">
              {report.clients.flatMap((client) =>
                client.feedbackNotes.map((note) => (
                  <div key={note.leadId} className="rounded-xl border border-[var(--line)] px-3 py-2">
                    <p className="text-sm font-medium">
                      {client.clientName} · {note.name} · {note.status}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {note.ad_name}: {note.notes}
                    </p>
                  </div>
                )),
              )}
            </div>
          </section>
        </>
      ) : (
        <p className="text-sm text-[var(--muted)]">Loading quality report…</p>
      )}
    </div>
  );
}

function ClientsPanel({
  companies,
  origin,
  globalSecret,
  secretSource,
  onChanged,
  onError,
}: {
  companies: Company[];
  origin: string;
  globalSecret: string;
  secretSource: string;
  onChanged: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userName, setUserName] = useState("");
  const [cardMessage, setCardMessage] = useState<Record<string, string>>({});
  const [extraEmail, setExtraEmail] = useState<Record<string, string>>({});
  const [extraName, setExtraName] = useState<Record<string, string>>({});
  const [extraPassword, setExtraPassword] = useState<Record<string, string>>({});

  async function createClient(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, serviceArea, email, password, userName }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      onError(data.error || "Unable to create client");
      return;
    }
    setName("");
    setServiceArea("");
    setEmail("");
    setPassword("");
    setUserName("");
    await onChanged("Client company and login created.");
  }

  async function rotate(id: string) {
    const response = await fetch(`/api/admin/clients/${id}/rotate-secret`, { method: "POST" });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      onError(data.error || "Unable to rotate secret");
      return;
    }
    setCardMessage((current) => ({ ...current, [id]: "Webhook secret rotated. Update GoHighLevel or Zapier with the new value." }));
    await onChanged("Webhook secret rotated. Update GoHighLevel or Zapier with the new value.");
  }

  async function sendTest(id: string) {
    const response = await fetch(`/api/admin/clients/${id}/test-lead`, { method: "POST" });
    const data = (await response.json()) as { error?: string; leadId?: string };
    if (!response.ok) {
      onError(data.error || "Unable to send test lead");
      return;
    }
    const text = `Test lead posted into the client portal (${data.leadId}).`;
    setCardMessage((current) => ({ ...current, [id]: text }));
    await onChanged(text);
  }

  async function addUser(companyId: string) {
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        companyId,
        name: extraName[companyId] ?? "",
        email: extraEmail[companyId] ?? "",
        password: extraPassword[companyId] ?? "",
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      onError(data.error || "Unable to create user");
      return;
    }
    setExtraEmail((current) => ({ ...current, [companyId]: "" }));
    setExtraName((current) => ({ ...current, [companyId]: "" }));
    setExtraPassword((current) => ({ ...current, [companyId]: "" }));
    setCardMessage((current) => ({ ...current, [companyId]: "Client user account created." }));
    await onChanged("Client user account created.");
  }

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    await onChanged("Copied to clipboard.");
  }

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <h2 className="font-semibold">Shared incoming-lead password</h2>
        <p className="help mt-1">
          Use this password when a form sends leads into the portal. Source: {secretSource || "generated"}.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <code className="rounded-xl border border-[var(--line)] px-3 py-2 font-mono text-xs break-all">{globalSecret}</code>
          <button className="btn btn-secondary" type="button" onClick={() => void copy(globalSecret)}>
            Copy password
          </button>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">Add a company</h2>
        <form className="mt-3 grid gap-3 md:grid-cols-2" onSubmit={(event) => void createClient(event)}>
          <div>
            <label className="lbl" htmlFor="company-name">Company name</label>
            <input id="company-name" className="field" value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
          <div>
            <label className="lbl" htmlFor="service-area">Service area</label>
            <input id="service-area" className="field" value={serviceArea} onChange={(event) => setServiceArea(event.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="client-user-name">Person&apos;s name</label>
            <input id="client-user-name" className="field" value={userName} onChange={(event) => setUserName(event.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="client-email">Email</label>
            <input id="client-email" className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div>
            <label className="lbl" htmlFor="client-password">Temporary password</label>
            <input id="client-password" className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </div>
          <button className="btn btn-primary" type="submit">
            Create client
          </button>
        </form>
      </section>

      {companies.map((company) => {
        const url = `${origin}${company.webhook_path}`;
        const curl = `curl -X POST '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-Webhook-Secret: ${company.webhook_secret}' \\\n  -d '${JSON.stringify(samplePayloadForSlug(company.slug))}'`;
        return (
          <section key={company.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{company.name}</h2>
                <p className="text-sm text-[var(--muted)]">
                  {company.service_area} · {company.lead_count} leads · {company.pending_count} waiting · {company.user_count} users
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-secondary" type="button" onClick={() => void rotate(company.id)}>
                  Make a new password
                </button>
                <button className="btn btn-primary" type="button" onClick={() => void sendTest(company.id)}>
                  Send test lead
                </button>
              </div>
            </div>
            {cardMessage[company.id] ? <p className="mt-3 text-sm text-[var(--success)]">{cardMessage[company.id]}</p> : null}
            <div className="mt-4 space-y-3">
              <CopyRow label="Incoming lead address" value={url} onCopy={copy} />
              <CopyRow label="Incoming lead password" value={company.webhook_secret} onCopy={copy} />
              <div>
                <p className="lbl">Sample connection text</p>
                <pre className="curl-block rounded-xl border border-[var(--line)] bg-[#101729] p-3 font-mono text-xs">
                  {curl}
                </pre>
                <button className="btn btn-secondary mt-2" type="button" onClick={() => void copy(curl)}>
                  Copy sample
                </button>
              </div>
              <div className="grid gap-2 md:grid-cols-4">
                <input
                  className="field"
                  placeholder="Additional user name"
                  value={extraName[company.id] ?? ""}
                  onChange={(event) => setExtraName((current) => ({ ...current, [company.id]: event.target.value }))}
                />
                <input
                  className="field"
                  placeholder="Additional user email"
                  value={extraEmail[company.id] ?? ""}
                  onChange={(event) => setExtraEmail((current) => ({ ...current, [company.id]: event.target.value }))}
                />
                <input
                  className="field"
                  placeholder="Temporary password"
                  type="password"
                  value={extraPassword[company.id] ?? ""}
                  onChange={(event) => setExtraPassword((current) => ({ ...current, [company.id]: event.target.value }))}
                />
                <button className="btn btn-secondary" type="button" onClick={() => void addUser(company.id)}>
                  Add user
                </button>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CopyRow({ label, value, onCopy }: { label: string; value: string; onCopy: (value: string) => Promise<void> }) {
  return (
    <div>
      <p className="lbl">{label}</p>
      <div className="flex flex-wrap gap-2">
        <code className="flex-1 rounded-xl border border-[var(--line)] px-3 py-2 font-mono text-xs break-all">{value}</code>
        <button className="btn btn-secondary" type="button" onClick={() => void onCopy(value)}>
          Copy
        </button>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-[var(--body)]">{label}</p>
      <p className="mt-1 text-base font-semibold break-words sm:text-lg">{value}</p>
    </div>
  );
}
