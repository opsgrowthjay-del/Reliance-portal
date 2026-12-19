"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BILL_RANGES,
  CREDIT_RANGE_OPTIONS,
  DISQUALIFICATION_REASONS,
  OWNS_HOME_OPTIONS,
  QUALIFICATION_ANSWERS,
  QUALIFICATION_STAGES,
  SUN_EXPOSURE_OPTIONS,
  YES_NO_OPTIONS,
  suggestedDisqualificationReasons,
  suggestedQualificationAnswers,
} from "@/lib/constants";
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
                    {lead.utility_provider || "Utility unknown"} · {lead.form_bill_range || `${formatMoney(lead.monthly_bill)} / mo`} ·{" "}
                    {lead.form_owns_home === "Yes" || lead.is_homeowner ? "Homeowner" : lead.form_owns_home === "No" || lead.is_homeowner === false ? "Not homeowner" : "Homeowner unknown"}
                    {lead.form_sun_exposure ? ` · ${lead.form_sun_exposure}` : ""}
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
  const [mode, setMode] = useState<"qualified" | "disqualified" | "">(
    lead.status === "disqualified" ? "disqualified" : lead.status === "qualified" ? "qualified" : "",
  );
  const [stage, setStage] = useState<(typeof QUALIFICATION_STAGES)[number]>(lead.qualification_stage || "Contacted");
  const [ownsHome, setOwnsHome] = useState(lead.form_owns_home || (lead.is_homeowner == null ? "" : lead.is_homeowner ? "Yes" : "No"));
  const [billRange, setBillRange] = useState(lead.form_bill_range || "");
  const [sunExposure, setSunExposure] = useState(lead.form_sun_exposure || "");
  const [creditRange, setCreditRange] = useState(lead.form_credit_range || "");
  const [existingSolar, setExistingSolar] = useState(lead.form_existing_solar || "");
  const [answers, setAnswers] = useState<string[]>(
    lead.qualification_answers?.length
      ? lead.qualification_answers
      : suggestedQualificationAnswers({
          form_owns_home: lead.form_owns_home,
          form_bill_range: lead.form_bill_range,
          form_sun_exposure: lead.form_sun_exposure,
          form_credit_range: lead.form_credit_range,
          form_existing_solar: lead.form_existing_solar,
        }),
  );
  const [appointment, setAppointment] = useState(lead.appointment_date || "");
  const [qNotes, setQNotes] = useState(lead.qualification_notes || "");
  const [reasons, setReasons] = useState<string[]>(
    lead.disqualification_reasons?.length
      ? lead.disqualification_reasons
      : suggestedDisqualificationReasons({
          form_owns_home: lead.form_owns_home,
          form_bill_range: lead.form_bill_range,
          form_sun_exposure: lead.form_sun_exposure,
          form_credit_range: lead.form_credit_range,
          form_existing_solar: lead.form_existing_solar,
        }),
  );
  const [dNotes, setDNotes] = useState(lead.disqualification_notes || "");
  const [replacement, setReplacement] = useState(lead.replacement_requested);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  function toggleValue(current: string[], value: string, setter: (next: string[]) => void) {
    setter(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  function chooseMode(next: "qualified" | "disqualified") {
    setMode(next);
    setSaved("");
    setError("");
    const form = {
      form_owns_home: ownsHome,
      form_bill_range: billRange,
      form_sun_exposure: sunExposure,
      form_credit_range: creditRange,
      form_existing_solar: existingSolar,
    };
    if (next === "qualified" && answers.length === 0) setAnswers(suggestedQualificationAnswers(form));
    if (next === "disqualified" && reasons.length === 0) setReasons(suggestedDisqualificationReasons(form));
  }

  async function save() {
    if (mode !== "qualified" && mode !== "disqualified") {
      setError("Choose whether this lead is qualified or not qualified");
      return;
    }
    setBusy(true);
    setError("");
    const formAnswers = {
      form_owns_home: ownsHome,
      form_bill_range: billRange,
      form_sun_exposure: sunExposure,
      form_credit_range: creditRange,
      form_existing_solar: existingSolar,
    };
    const payload =
      mode === "qualified"
        ? {
            status: "qualified",
            qualification_stage: stage,
            qualification_answers: answers,
            appointment_date: appointment || null,
            qualification_notes: qNotes,
            ...formAnswers,
          }
        : {
            status: "disqualified",
            disqualification_reasons: reasons,
            disqualification_notes: dNotes,
            replacement_requested: replacement,
            ...formAnswers,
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
          <Info label="Campaign" value={lead.campaign_name || "—"} />
          <Info label="Ad set / ad" value={`${lead.adset_name || "—"} · ${lead.ad_name || "—"}`} />
          <Info label="Ad ID / source" value={`${lead.ad_id || "—"} · ${lead.source || "—"}`} />
          <Info label="Creative hook" value={lead.creative_hook || "—"} />
        </div>
        {lead.credit_notes ? <p className="mt-3 text-sm text-[var(--muted)]">{lead.credit_notes}</p> : null}

        <div className="mt-5 space-y-3">
          <h3 className="font-semibold">Form answers</h3>
          <p className="text-sm text-[var(--muted)]">These match the homeowner onboarding questions. Tap to confirm or correct what the lead submitted.</p>
          <ChoiceGroup label="Owns home" options={OWNS_HOME_OPTIONS} value={ownsHome} onChange={setOwnsHome} />
          <ChoiceGroup label="Monthly power bill" options={BILL_RANGES} value={billRange} onChange={setBillRange} />
          <ChoiceGroup label="Roof sun exposure" options={SUN_EXPOSURE_OPTIONS} value={sunExposure} onChange={setSunExposure} />
          <ChoiceGroup label="Credit score range" options={CREDIT_RANGE_OPTIONS} value={creditRange} onChange={setCreditRange} />
          <ChoiceGroup label="Existing solar system" options={YES_NO_OPTIONS} value={existingSolar} onChange={setExistingSolar} />
        </div>

        <div className="mt-5">
          <p className="lbl">Is this lead qualified?</p>
          <div className="choice-row">
            <button className={`choice ${mode === "qualified" ? "choice-on" : ""}`} type="button" aria-pressed={mode === "qualified"} onClick={() => chooseMode("qualified")}>
              Qualified
            </button>
            <button className={`choice ${mode === "disqualified" ? "choice-bad" : ""}`} type="button" aria-pressed={mode === "disqualified"} onClick={() => chooseMode("disqualified")}>
              Not qualified
            </button>
          </div>
        </div>

        {mode === "qualified" ? (
          <div className="mt-4 space-y-3">
            <div>
              <p className="lbl">How did this lead qualify?</p>
              <div className="choice-row">
                {QUALIFICATION_ANSWERS.map((answer) => (
                  <button
                    key={answer}
                    className={`choice ${answers.includes(answer) ? "choice-on" : ""}`}
                    type="button"
                    aria-pressed={answers.includes(answer)}
                    onClick={() => toggleValue(answers, answer, setAnswers)}
                  >
                    {answer}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="lbl">Qualification stage</p>
              <div className="choice-row">
                {QUALIFICATION_STAGES.map((item) => (
                  <button
                    key={item}
                    className={`choice ${stage === item ? "choice-on" : ""}`}
                    type="button"
                    aria-pressed={stage === item}
                    onClick={() => setStage(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="lbl">Appointment date</label>
              <input className="field" type="date" value={appointment} onChange={(event) => setAppointment(event.target.value)} />
            </div>
            <div>
              <label className="lbl">Notes</label>
              <textarea className="field min-h-24" value={qNotes} onChange={(event) => setQNotes(event.target.value)} />
            </div>
          </div>
        ) : null}

        {mode === "disqualified" ? (
          <div className="mt-4 space-y-3">
            <div>
              <p className="lbl">Why is this lead not qualified? Choose every reason that applies.</p>
              <div className="choice-row">
                {DISQUALIFICATION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    className={`choice ${reasons.includes(reason) ? "choice-bad" : ""}`}
                    type="button"
                    aria-pressed={reasons.includes(reason)}
                    onClick={() => toggleValue(reasons, reason, setReasons)}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="lbl">Notes</label>
              <textarea className="field min-h-24" value={dNotes} onChange={(event) => setDNotes(event.target.value)} />
            </div>
            <label className="choice flex w-full items-center gap-3 text-sm">
              <input
                className="h-5 w-5 accent-[var(--emerald)]"
                type="checkbox"
                checked={replacement}
                onChange={(event) => setReplacement(event.target.checked)}
              />
              Request replacement review
            </label>
          </div>
        ) : null}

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

function ChoiceGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className="lbl">{label}</p>
      <div className="choice-row">
        {options.map((option) => (
          <button
            key={option}
            className={`choice ${value === option ? "choice-on" : ""}`}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
