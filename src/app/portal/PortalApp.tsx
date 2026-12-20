"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { BrandMark } from "../BrandMark";

type StatusFilter = "all" | "new" | "qualified" | "disqualified";

export function PortalApp({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [status, setStatus] = useState<StatusFilter>("new");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showDates, setShowDates] = useState(false);
  const [selected, setSelected] = useState<LeadRecord | null>(null);
  const [events, setEvents] = useState<LeadEvent[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [statsLeads, setStatsLeads] = useState<LeadRecord[]>([]);
  const [notice, setNotice] = useState("");

  async function load(nextStatus = status) {
    setLoading(true);
    const params = new URLSearchParams();
    if (nextStatus !== "all") params.set("status", nextStatus);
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
      setError(data.error || "The leads could not be loaded. Please try again.");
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
    setNotice("");
    const response = await fetch(`/api/leads/${lead.id}`);
    const data = (await response.json()) as { lead?: LeadRecord; events?: LeadEvent[]; error?: string };
    if (!response.ok || !data.lead) {
      setError(data.error || "That lead could not be opened. Please try again.");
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

  function chooseFilter(next: StatusFilter) {
    setStatus(next);
    setNotice("");
  }

  return (
    <div className="min-h-screen pb-10">
      <header className="glass">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-4">
          <BrandMark
            kicker="Reliance Client Portal"
            title={user.companyName || "Your leads"}
            detail={`Signed in as ${user.name}. Sample leads for practice.`}
          />
          <button className="btn btn-secondary" type="button" onClick={() => void logout()}>
            Sign out
          </button>
        </div>
      </header>

      <main id="main" className="shell mt-5 space-y-4">
        <section className="card p-4">
          <h2 className="text-xl font-semibold">Your leads</h2>
          <p className="help mt-1">
            {counts.new === 0
              ? "No leads are waiting. Tap a number below to look at leads you already reviewed."
              : counts.new === 1
                ? "1 lead still needs a review. Tap the lead to start."
                : `${counts.new} leads still need a review. Tap a lead to start.`}
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3" aria-label="Lead counts">
          <StatButton label="Needs review" value={counts.new} pressed={status === "new"} onClick={() => chooseFilter("new")} />
          <StatButton label="All leads" value={counts.all} pressed={status === "all"} onClick={() => chooseFilter("all")} />
          <StatButton label="Good leads" value={counts.qualified} pressed={status === "qualified"} onClick={() => chooseFilter("qualified")} />
          <StatButton
            label="Not a good fit"
            value={counts.disqualified}
            pressed={status === "disqualified"}
            onClick={() => chooseFilter("disqualified")}
          />
        </section>

        <section className="card p-4">
          <label className="lbl" htmlFor="lead-search">
            Find a lead
          </label>
          <div className="grid gap-3">
            <input
              id="lead-search"
              className="field"
              placeholder="Type a name, phone, or city"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void load();
              }}
            />
            <button className="btn btn-secondary" type="button" onClick={() => void load()}>
              Search
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              aria-expanded={showDates}
              onClick={() => setShowDates((current) => !current)}
            >
              {showDates ? "Hide date filters" : "Filter by date"}
            </button>
            {showDates ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="lbl" htmlFor="from-date">
                    From date
                  </label>
                  <input id="from-date" className="field" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                </div>
                <div>
                  <label className="lbl" htmlFor="to-date">
                    To date
                  </label>
                  <input id="to-date" className="field" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {notice ? (
          <p className="text-[var(--success)]" role="status">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="text-[var(--rose)]" role="alert">
            {error}
          </p>
        ) : null}
        {loading ? (
          <p className="help" role="status">
            Loading leads…
          </p>
        ) : null}

        <section className="space-y-3" aria-live="polite">
          {leads.map((lead) => (
            <button key={lead.id} className="card lead-card p-4" type="button" onClick={() => void openLead(lead)}>
              <span className="block text-xl font-semibold">{lead.full_name}</span>
              <span className={`badge badge-${lead.status} mt-2`}>{statusLabel(lead.status)}</span>
              <p className="mt-2 text-[var(--body)]">
                {lead.phone || "No phone"} · {lead.city}, {lead.state}
              </p>
              <p className="mt-1 text-[var(--body)]">
                {lead.form_bill_range || `${formatMoney(lead.monthly_bill)} a month`}
                {" · "}
                {lead.form_owns_home === "Yes" || lead.is_homeowner ? "Owns the home" : lead.form_owns_home === "No" || lead.is_homeowner === false ? "Does not own the home" : "Home ownership unknown"}
              </p>
              <p className="mt-1 text-[var(--body)]">Came in {formatWhen(lead.submitted_at)}</p>
              <span className="btn btn-primary mt-3 w-full">Review this lead</span>
            </button>
          ))}
          {!loading && leads.length === 0 ? (
            <div className="card p-6">
              <p className="font-semibold">No leads in this list.</p>
              <p className="help mt-1">Tap All leads, or clear the search and try again.</p>
            </div>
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
            setNotice(
              lead.status === "qualified"
                ? `${lead.full_name} was saved as a good lead.`
                : `${lead.full_name} was saved as not a good fit.`,
            );
            void load();
          }}
        />
      ) : null}
    </div>
  );
}

function StatButton({
  label,
  value,
  pressed,
  onClick,
}: {
  label: string;
  value: number;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button className="card stat-button p-4" type="button" aria-pressed={pressed} onClick={onClick}>
      <span className="block text-sm font-semibold text-[var(--body)]">{label}</span>
      <span className="mt-1 block text-3xl font-semibold">{value}</span>
    </button>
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
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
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
  const [busy, setBusy] = useState(false);
  const [tapNote, setTapNote] = useState("");

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = sheetRef.current;
    root?.querySelector<HTMLElement>("button")?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll<HTMLElement>("button, input, textarea, select")].filter(
        (item) => !item.hasAttribute("disabled"),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);

  function noteTap(text: string) {
    setTapNote(text);
  }

  function toggleValue(current: string[], value: string, setter: (next: string[]) => void) {
    const selected = current.includes(value);
    setter(selected ? current.filter((item) => item !== value) : [...current, value]);
    noteTap(selected ? `${value} removed` : `${value} selected`);
  }

  function chooseMode(next: "qualified" | "disqualified") {
    setMode(next);
    setError("");
    noteTap(next === "qualified" ? "Good lead selected" : "Not a good fit selected");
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

  function goNext() {
    setError("");
    if (step === 2 && mode !== "qualified" && mode !== "disqualified") {
      setError("Tap Good lead or Not a good fit before continuing.");
      return;
    }
    if (step === 2 && mode === "qualified" && answers.length === 0) {
      setError("Tap at least one reason this is a good lead.");
      return;
    }
    if (step === 2 && mode === "disqualified" && reasons.length === 0) {
      setError("Tap at least one reason this is not a good fit.");
      return;
    }
    setStep((current) => Math.min(3, current + 1));
    setTapNote("");
  }

  async function save() {
    if (mode !== "qualified" && mode !== "disqualified") {
      setError("Tap Good lead or Not a good fit before saving.");
      setStep(2);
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
      setError(plainSaveError(data.error));
      return;
    }
    setDone(true);
    onSaved(data.lead, data.events ?? []);
  }

  const stepTitle = done ? "Saved" : step === 1 ? "Step 1 of 3: Check the answers" : step === 2 ? "Step 2 of 3: Make your choice" : "Step 3 of 3: Save";

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-6">
      <div
        ref={sheetRef}
        className="card review-sheet max-w-2xl rounded-b-none sm:rounded-[18px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
      >
        <div className="review-sheet-body">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--blue-light)]">{stepTitle}</p>
              <h2 id="review-title" className="text-2xl font-semibold">
                {lead.full_name}
              </h2>
              <p className="text-[var(--body)]">
                {lead.phone || "No phone"}
                {lead.city ? ` · ${lead.city}, ${lead.state}` : ""}
              </p>
            </div>
            <button className="btn btn-secondary" type="button" onClick={onClose}>
              Close
            </button>
          </div>

          {!done ? (
            <div className="step-pills" aria-hidden="true">
              <span className={`step-pill ${step >= 1 ? "step-pill-on" : ""}`} />
              <span className={`step-pill ${step >= 2 ? "step-pill-on" : ""}`} />
              <span className={`step-pill ${step >= 3 ? "step-pill-on" : ""}`} />
            </div>
          ) : null}

          <p className="sr-only" aria-live="polite">
            {tapNote}
          </p>

          {done ? (
            <div className="mt-5">
              <p className="text-xl font-semibold text-[var(--success)]" role="status">
                Saved.
              </p>
              <p className="help mt-2">
                {mode === "qualified"
                  ? `${lead.full_name} is marked as a good lead.`
                  : `${lead.full_name} is marked as not a good fit.`}
              </p>
            </div>
          ) : null}

          {!done && step === 1 ? (
            <div className="mt-5 space-y-4">
              <p className="help">Check what the homeowner submitted. Tap an answer only if you need to correct it.</p>
              <ChoiceGroup
                label="Do they own the home?"
                options={OWNS_HOME_OPTIONS}
                value={ownsHome}
                onChange={(value) => {
                  setOwnsHome(value);
                  noteTap(`Owns the home: ${value}`);
                }}
              />
              <ChoiceGroup
                label="Monthly power bill"
                options={BILL_RANGES}
                value={billRange}
                onChange={(value) => {
                  setBillRange(value);
                  noteTap(`Power bill: ${value}`);
                }}
              />
              <ChoiceGroup
                label="How much sun does the roof get?"
                options={SUN_EXPOSURE_OPTIONS}
                value={sunExposure}
                onChange={(value) => {
                  setSunExposure(value);
                  noteTap(`Roof sun: ${value}`);
                }}
              />
              <ChoiceGroup
                label="Credit score"
                options={CREDIT_RANGE_OPTIONS}
                value={creditRange}
                onChange={(value) => {
                  setCreditRange(value);
                  noteTap(`Credit: ${value}`);
                }}
              />
              <ChoiceGroup
                label="Do they already have solar?"
                options={YES_NO_OPTIONS}
                value={existingSolar}
                onChange={(value) => {
                  setExistingSolar(value);
                  noteTap(`Existing solar: ${value}`);
                }}
              />
              <details className="rounded-xl border border-[var(--line)] p-3">
                <summary className="cursor-pointer font-semibold">More lead details</summary>
                <div className="mt-3 grid gap-3">
                  <Info label="Address" value={`${lead.city}, ${lead.state} ${lead.zip}`} />
                  <Info label="Utility" value={lead.utility_provider || "Not listed"} />
                  <Info label="Ad" value={lead.ad_name || "Not listed"} />
                </div>
              </details>
            </div>
          ) : null}

          {!done && step === 2 ? (
            <div className="mt-5 space-y-4">
              <p className="help">Tap one answer. The button will highlight so you can see your choice.</p>
              <div className="grid gap-3">
                <button
                  className={`btn big-choice ${mode === "qualified" ? "btn-good" : "btn-secondary"}`}
                  type="button"
                  aria-pressed={mode === "qualified"}
                  onClick={() => chooseMode("qualified")}
                >
                  {mode === "qualified" ? "✓ Good lead" : "Good lead"}
                </button>
                <button
                  className={`btn big-choice ${mode === "disqualified" ? "btn-danger" : "btn-secondary"}`}
                  type="button"
                  aria-pressed={mode === "disqualified"}
                  onClick={() => chooseMode("disqualified")}
                >
                  {mode === "disqualified" ? "✓ Not a good fit" : "Not a good fit"}
                </button>
              </div>

              {mode === "qualified" ? (
                <div className="space-y-4">
                  <div>
                    <p className="lbl">Why is this a good lead? Tap every reason that fits.</p>
                    <p className="help mb-2">Some reasons may already be chosen from the form. Tap a reason to add it or take it off.</p>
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
                    <p className="lbl">Where are you with this lead?</p>
                    <div className="choice-row">
                      {QUALIFICATION_STAGES.map((item) => (
                        <button
                          key={item}
                          className={`choice ${stage === item ? "choice-on" : ""}`}
                          type="button"
                          aria-pressed={stage === item}
                          onClick={() => {
                            setStage(item);
                            noteTap(`Stage: ${item}`);
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              {mode === "disqualified" ? (
                <div>
                  <p className="lbl">Why is this not a good fit? Tap every reason that applies.</p>
                  <p className="help mb-2">Some reasons may already be chosen from the form. Tap a reason to add it or take it off.</p>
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
              ) : null}
            </div>
          ) : null}

          {!done && step === 3 ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-[var(--line)] p-3">
                <p className="font-semibold">Please check this before saving</p>
                <p className="help mt-2">
                  {mode === "qualified" ? "Good lead" : "Not a good fit"}
                  {mode === "qualified" ? ` · ${stage}` : ""}
                </p>
                <p className="help mt-1">
                  {mode === "qualified" ? answers.join(", ") : reasons.join(", ")}
                </p>
              </div>
              {mode === "qualified" ? (
                <div>
                  <label className="lbl" htmlFor="appointment-date">
                    Appointment date, if you have one
                  </label>
                  <input
                    id="appointment-date"
                    className="field"
                    type="date"
                    value={appointment}
                    onChange={(event) => setAppointment(event.target.value)}
                  />
                </div>
              ) : (
                <label className="choice flex w-full items-center gap-3">
                  <input
                    className="h-6 w-6 accent-[var(--blue)]"
                    type="checkbox"
                    checked={replacement}
                    onChange={(event) => {
                      setReplacement(event.target.checked);
                      noteTap(event.target.checked ? "Replacement review selected" : "Replacement review removed");
                    }}
                  />
                  Ask for a replacement review
                </label>
              )}
              <div>
                <label className="lbl" htmlFor="review-notes">
                  Notes, if you want to add any
                </label>
                <textarea
                  id="review-notes"
                  className="field min-h-24"
                  value={mode === "qualified" ? qNotes : dNotes}
                  onChange={(event) => (mode === "qualified" ? setQNotes(event.target.value) : setDNotes(event.target.value))}
                />
              </div>
              {events.length > 0 ? (
                <details className="rounded-xl border border-[var(--line)] p-3">
                  <summary className="cursor-pointer font-semibold">See earlier changes</summary>
                  <div className="mt-3 space-y-2">
                    {events.map((event) => (
                      <div key={event.id}>
                        <p>{event.summary}</p>
                        <p className="text-sm text-[var(--muted)]">
                          {event.actor_label} · {formatWhen(event.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="review-sheet-save">
          {error ? (
            <p className="text-[var(--rose)]" role="alert">
              {error}
            </p>
          ) : null}
          {tapNote && !done ? (
            <p className={mode === "disqualified" ? "text-[var(--peach)]" : "text-[var(--success)]"} role="status">
              {tapNote}
            </p>
          ) : null}
          {done ? (
            <button className="btn btn-primary w-full" type="button" onClick={onClose}>
              Back to my leads
            </button>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {step > 1 ? (
                <button className="btn btn-secondary w-full" type="button" onClick={() => setStep((current) => current - 1)}>
                  Back
                </button>
              ) : (
                <button className="btn btn-secondary w-full" type="button" onClick={onClose}>
                  Cancel
                </button>
              )}
              {step < 3 ? (
                <button className="btn btn-primary w-full" type="button" onClick={goNext}>
                  Next
                </button>
              ) : (
                <button className="btn btn-primary w-full" type="button" disabled={busy} onClick={() => void save()}>
                  {busy ? "Saving…" : "Save this review"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] px-3 py-2">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p>{value}</p>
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
    <fieldset>
      <legend className="lbl">{label}</legend>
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
    </fieldset>
  );
}

function plainSaveError(message?: string): string {
  if (message === "Choose how this lead qualified") return "Tap at least one reason this is a good lead.";
  if (message === "Choose at least one disqualification reason") return "Tap at least one reason this is not a good fit.";
  if (message === "Choose a qualification stage") return "Tap where you are with this lead.";
  return message || "This review could not be saved. Please try again.";
}
