"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DISQUALIFICATION_REASONS, QUALIFICATION_STAGES } from "@/lib/constants";
import { formatMoney, formatWhen, statusLabel } from "@/lib/format";
import type { LeadEvent, LeadRecord, SessionUser } from "@/lib/types";

type StatusFilter = "all" | "new" | "qualified" | "disqualified";

export function PortalApp({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<LeadRecord | null>(null);
  const [events, setEvents] = useState<LeadEvent[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [statsLeads, setStatsLeads] = useState<LeadRecord[]>([]);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    if (query.trim()) params.set("q", query.trim());
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const statsParams = new URLSearchParams();
    if (query.trim()) statsParams.set("q", query.trim());
    if (from) statsParams.set("from", from);
    if (to) statsParams.set("to", to);
    const [response, statsResponse] = await Promise.all([
      fetch(`/api/leads?${params.toString()}`),
      fetch(`/api/leads?${statsParams.toString()}`),
    ]);
    const data = (await response.json()) as { leads?: LeadRecord[]; error?: string };
    const statsData = (await statsResponse.json()) as { leads?: LeadRecord[] };
    if (!response.ok) {
      setError(data.error || "Unable to load leads");
      setLoading(false);
      return;
    }
    setLeads(data.leads ?? []);
    setStatsLeads(statsData.leads ?? data.leads ?? []);
    setError("");
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, from, to]);

  const counts = useMemo(() => {
    return {
      all: statsLeads.length,
      new: statsLeads.filter((lead) => lead.status === "new").length,
      qualified: statsLeads.filter((lead) => lead.status === "qualified").length,
      disqualified: statsLeads.filter((lead) => lead.status === "disqualified").length,
    };
  }, [statsLeads]);

  async function openLead(lead: LeadRecord) {
    const response = await fetch(`/api/leads/${lead.id}`);
    const data = (await response.json()) as { lead?: LeadRecord; events?: LeadEvent[]; error?: string };
    if (!response.ok || !data.lead) {
      setError(data.error || "Unable to open lead");
      return;
    }
    setSelected(data.lead);
    setEvents(data.events ?? []);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen pb-10">
      <header className="border-b border-[var(--line)] bg-[#08141d]/90 backdrop-blur">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[var(--emerald)] uppercase">Lead Reliance</p>
            <h1 className="text-xl font-semibold">{user.companyName}</h1>
            <p className="text-sm text-[var(--muted)]">Signed in as {user.name}. Sample data preview.</p>
          </div>
          <button className="btn btn-secondary" type="button" onClick={() => void logout()}>
            Sign out
          </button>
        </div>
      </header>

      <main className="shell mt-5 space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="In this view" value={String(counts.all)} />
          <Stat label="New" value={String(counts.new)} />
          <Stat label="Qualified" value={String(counts.qualified)} />
          <Stat label="Disqualified" value={String(counts.disqualified)} />
        </section>

        <section className="card p-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "new", "qualified", "disqualified"] as StatusFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                className={`btn ${status === item ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setStatus(item)}
              >
                {item === "all" ? "All" : statusLabel(item)}
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-[1.4fr_0.8fr_0.8fr_auto]">
            <input
              className="field"
              placeholder="Search name, phone, city, or ad"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void load();
              }}
            />
            <input className="field" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            <input className="field" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
            <button className="btn btn-secondary" type="button" onClick={() => void load()}>
              Search
            </button>
          </div>
        </section>

        {error ? <p className="text-sm text-[var(--rose)]">{error}</p> : null}
        {loading ? <p className="text-sm text-[var(--muted)]">Loading leads…</p> : null}

        <section className="space-y-3">
          {leads.map((lead) => (
            <article key={lead.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{lead.full_name}</h2>
                    <span className={`badge badge-${lead.status}`}>{statusLabel(lead.status)}</span>
                    {lead.qualification_stage ? <span className="badge badge-qualified">{lead.qualification_stage}</span> : null}
                    {lead.replacement_requested ? <span className="badge badge-disqualified">Replacement review</span> : null}
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {lead.phone || "No phone"} · {lead.city}, {lead.state} {lead.zip}
                  </p>
                  <p className="mt-1 text-sm">
                    {lead.utility_provider || "Utility unknown"} · {formatMoney(lead.monthly_bill)} / mo ·{" "}
                    {lead.is_homeowner == null ? "Homeowner unknown" : lead.is_homeowner ? "Homeowner" : "Not homeowner"}
                  </p>
                  <p className="mt-2 text-sm text-[var(--navy)]">
                    {lead.campaign_name || "No campaign"} · {lead.ad_name || "No ad"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Submitted {formatWhen(lead.submitted_at)}</p>
                </div>
                <button className="btn btn-primary" type="button" onClick={() => void openLead(lead)}>
                  Review lead
                </button>
              </div>
            </article>
          ))}
          {!loading && leads.length === 0 ? (
            <div className="card p-6 text-sm text-[var(--muted)]">No leads match these filters.</div>
          ) : null}
        </section>
      </main>

      {selected ? (
        <LeadDrawer
          lead={selected}
          events={events}
          onClose={() => setSelected(null)}
          onSaved={(lead, nextEvents) => {
            setSelected(lead);
            setEvents(nextEvents);
            void load();
          }}
        />
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs tracking-wide text-[var(--muted)] uppercase">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function LeadDrawer({
  lead,
  events,
  onClose,
  onSaved,
}: {
  lead: LeadRecord;
  events: LeadEvent[];
  onClose: () => void;
  onSaved: (lead: LeadRecord, events: LeadEvent[]) => void;
}) {
  const [mode, setMode] = useState<"qualified" | "disqualified">(
    lead.status === "disqualified" ? "disqualified" : "qualified",
  );
  const [stage, setStage] = useState<(typeof QUALIFICATION_STAGES)[number]>(lead.qualification_stage || "Contacted");
  const [bill, setBill] = useState(lead.verified_monthly_bill ? String(lead.verified_monthly_bill) : lead.monthly_bill ? String(lead.monthly_bill) : "");
  const [roof, setRoof] = useState(lead.roof_shade_fit || "");
  const [credit, setCredit] = useState(lead.credit_financing_fit || "");
  const [appointment, setAppointment] = useState(lead.appointment_date || "");
  const [qNotes, setQNotes] = useState(lead.qualification_notes || "");
  const [reasons, setReasons] = useState<string[]>(lead.disqualification_reasons || []);
  const [dNotes, setDNotes] = useState(lead.disqualification_notes || "");
  const [replacement, setReplacement] = useState(lead.replacement_requested);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  function toggleReason(reason: string) {
    setReasons((current) => (current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason]));
  }

  async function save() {
    setBusy(true);
    setError("");
    const payload =
      mode === "qualified"
        ? {
            status: "qualified",
            qualification_stage: stage,
            verified_monthly_bill: bill ? Number(bill) : null,
            roof_shade_fit: roof,
            credit_financing_fit: credit,
            appointment_date: appointment || null,
            qualification_notes: qNotes,
          }
        : {
            status: "disqualified",
            disqualification_reasons: reasons,
            disqualification_notes: dNotes,
            replacement_requested: replacement,
          };
    const response = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { lead?: LeadRecord; events?: LeadEvent[]; error?: string };
    setBusy(false);
    if (!response.ok || !data.lead) {
      setError(data.error || "Unable to save disposition");
      return;
    }
    setSaved("Disposition saved.");
    onSaved(data.lead, data.events ?? []);
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-6">
      <div className="card max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-b-none p-5 sm:rounded-[18px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.16em] text-[var(--emerald)] uppercase">Lead review</p>
            <h2 className="text-2xl font-semibold">{lead.full_name}</h2>
            <p className="text-sm text-[var(--muted)]">
              {lead.phone} · {lead.email || "No email"}
            </p>
          </div>
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Info label="Location" value={`${lead.city}, ${lead.state} ${lead.zip}`} />
          <Info label="Utility / bill" value={`${lead.utility_provider || "—"} · ${formatMoney(lead.monthly_bill)}`} />
          <Info label="Homeowner" value={lead.is_homeowner == null ? "Unknown" : lead.is_homeowner ? "Yes" : "No"} />
          <Info label="Credit" value={`${lead.credit_tier || "—"} ${lead.credit_notes ? `· ${lead.credit_notes}` : ""}`} />
          <Info label="Campaign" value={lead.campaign_name || "—"} />
          <Info label="Ad set / ad" value={`${lead.adset_name || "—"} · ${lead.ad_name || "—"}`} />
          <Info label="Ad ID / source" value={`${lead.ad_id || "—"} · ${lead.source || "—"}`} />
          <Info label="Creative hook" value={lead.creative_hook || "—"} />
        </div>

        <div className="mt-5 flex gap-2">
          <button className={`btn ${mode === "qualified" ? "btn-primary" : "btn-secondary"}`} type="button" onClick={() => setMode("qualified")}>
            Qualified
          </button>
          <button className={`btn ${mode === "disqualified" ? "btn-danger" : "btn-secondary"}`} type="button" onClick={() => setMode("disqualified")}>
            Disqualified
          </button>
        </div>

        {mode === "qualified" ? (
          <div className="mt-4 space-y-3">
            <div>
              <label className="lbl">Qualification stage</label>
              <select
                className="field"
                value={stage}
                onChange={(event) => setStage(event.target.value as (typeof QUALIFICATION_STAGES)[number])}
              >
                {QUALIFICATION_STAGES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="lbl">Verified monthly bill</label>
                <input className="field" value={bill} onChange={(event) => setBill(event.target.value)} />
              </div>
              <div>
                <label className="lbl">Appointment date</label>
                <input className="field" type="date" value={appointment} onChange={(event) => setAppointment(event.target.value)} />
              </div>
            </div>
            <div>
              <label className="lbl">Roof / shade fit</label>
              <input className="field" value={roof} onChange={(event) => setRoof(event.target.value)} />
            </div>
            <div>
              <label className="lbl">Credit / financing fit</label>
              <input className="field" value={credit} onChange={(event) => setCredit(event.target.value)} />
            </div>
            <div>
              <label className="lbl">Notes</label>
              <textarea className="field min-h-24" value={qNotes} onChange={(event) => setQNotes(event.target.value)} />
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid gap-2">
              {DISQUALIFICATION_REASONS.map((reason) => (
                <label key={reason} className="flex items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
                  <input type="checkbox" checked={reasons.includes(reason)} onChange={() => toggleReason(reason)} />
                  {reason}
                </label>
              ))}
            </div>
            <div>
              <label className="lbl">Explanation</label>
              <textarea className="field min-h-24" value={dNotes} onChange={(event) => setDNotes(event.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={replacement} onChange={(event) => setReplacement(event.target.checked)} />
              Request replacement review
            </label>
          </div>
        )}

        {error ? <p className="mt-3 text-sm text-[var(--rose)]">{error}</p> : null}
        {saved ? <p className="mt-3 text-sm text-[var(--emerald)]">{saved}</p> : null}
        <button className="btn btn-primary mt-4 w-full" type="button" disabled={busy} onClick={() => void save()}>
          {busy ? "Saving…" : "Save disposition"}
        </button>

        <div className="mt-6">
          <h3 className="font-semibold">Edit history</h3>
          <div className="mt-3 space-y-2">
            {events.map((event) => (
              <div key={event.id} className="rounded-xl border border-[var(--line)] px-3 py-2">
                <p className="text-sm">{event.summary}</p>
                <p className="text-xs text-[var(--muted)]">
                  {event.actor_label} · {formatWhen(event.created_at)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] px-3 py-2">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}
