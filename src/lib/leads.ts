import {
  BILL_RANGES,
  CREDIT_RANGE_OPTIONS,
  DISQUALIFICATION_REASONS,
  LEGACY_DISQUALIFICATION_REASONS,
  OWNS_HOME_OPTIONS,
  QUALIFICATION_ANSWERS,
  QUALIFICATION_STAGES,
  SUN_EXPOSURE_OPTIONS,
  YES_NO_OPTIONS,
  type LeadStatus,
} from "./constants";
import { newId } from "./crypto";
import { sql } from "./db";
import type { LeadEvent, LeadRecord, SessionUser } from "./types";

const LEAD_COLUMNS = `
  l.id, l.company_id, c.name as company_name, l.full_name, l.phone, l.email, l.city, l.state, l.zip,
  l.utility_provider, l.monthly_bill, l.is_homeowner, l.credit_tier, l.credit_notes, l.submitted_at,
  l.campaign_name, l.adset_name, l.ad_name, l.ad_id, l.creative_hook, l.source, l.status,
  l.qualification_stage, l.verified_monthly_bill, l.roof_shade_fit, l.credit_financing_fit,
  l.appointment_date, l.qualification_notes, l.qualification_answers, l.form_owns_home, l.form_bill_range,
  l.form_sun_exposure, l.form_credit_range, l.form_existing_solar, l.disqualification_reasons, l.disqualification_notes,
  l.replacement_requested, l.created_at, l.updated_at
`;

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

function allowedChoice(value: string | undefined, options: readonly string[], fallback: string, label: string): string {
  if (value == null || value === "") return fallback;
  if (options.includes(value)) return value;
  throw new Error(`Choose a valid ${label}`);
}

function normalizeLead(row: LeadRecord): LeadRecord {
  return {
    ...row,
    disqualification_reasons: asStringArray(row.disqualification_reasons),
    qualification_answers: asStringArray(row.qualification_answers),
    form_owns_home: row.form_owns_home || "",
    form_bill_range: row.form_bill_range || "",
    form_sun_exposure: row.form_sun_exposure || "",
    form_credit_range: row.form_credit_range || "",
    form_existing_solar: row.form_existing_solar || "",
    submitted_at: toIso(row.submitted_at),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
    appointment_date: row.appointment_date ? String(row.appointment_date).slice(0, 10) : null,
  };
}

export type LeadFilters = {
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  companyId?: string;
};

export async function listLeads(user: SessionUser, filters: LeadFilters): Promise<LeadRecord[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (user.role === "client") {
    params.push(user.companyId);
    clauses.push(`l.company_id = $${params.length}`);
  } else if (filters.companyId) {
    params.push(filters.companyId);
    clauses.push(`l.company_id = $${params.length}`);
  }

  if (filters.status && filters.status !== "all" && ["new", "qualified", "disqualified"].includes(filters.status)) {
    params.push(filters.status);
    clauses.push(`l.status = $${params.length}`);
  }

  if (filters.from) {
    params.push(filters.from);
    clauses.push(`(l.submitted_at at time zone 'America/New_York')::date >= $${params.length}::date`);
  }
  if (filters.to) {
    params.push(filters.to);
    clauses.push(`(l.submitted_at at time zone 'America/New_York')::date <= $${params.length}::date`);
  }

  const q = filters.q?.trim() ?? "";
  if (q) {
    params.push(`%${q.slice(0, 80)}%`);
    clauses.push(
      `(l.full_name ilike $${params.length} or l.phone ilike $${params.length} or l.email ilike $${params.length} or l.city ilike $${params.length} or l.ad_name ilike $${params.length} or l.campaign_name ilike $${params.length})`,
    );
  }

  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  const rows = await sql<LeadRecord>(
    `select ${LEAD_COLUMNS}
     from leads l
     join companies c on c.id = l.company_id
     ${where}
     order by l.submitted_at desc
     limit 200`,
    params,
  );
  return rows.map(normalizeLead);
}

export async function getLeadForUser(user: SessionUser, leadId: string): Promise<LeadRecord | null> {
  const params: unknown[] = [leadId];
  let scope = "";
  if (user.role === "client") {
    params.push(user.companyId);
    scope = "and l.company_id = $2";
  }
  const rows = await sql<LeadRecord>(
    `select ${LEAD_COLUMNS}
     from leads l
     join companies c on c.id = l.company_id
     where l.id = $1 ${scope}
     limit 1`,
    params,
  );
  return rows[0] ? normalizeLead(rows[0]) : null;
}

export async function getLeadEvents(user: SessionUser, leadId: string): Promise<LeadEvent[]> {
  const lead = await getLeadForUser(user, leadId);
  if (!lead) return [];
  const rows = await sql<LeadEvent>(
    `select id, lead_id, actor_label, event_type, summary, created_at
     from lead_events
     where lead_id = $1 and company_id = $2
     order by created_at desc`,
    [leadId, lead.company_id],
  );
  return rows.map((row) => ({ ...row, created_at: toIso(row.created_at) }));
}

export type DispositionInput = {
  status: LeadStatus;
  qualification_stage?: string;
  verified_monthly_bill?: number | null;
  roof_shade_fit?: string;
  credit_financing_fit?: string;
  appointment_date?: string | null;
  qualification_notes?: string;
  qualification_answers?: string[];
  form_owns_home?: string;
  form_bill_range?: string;
  form_sun_exposure?: string;
  form_credit_range?: string;
  form_existing_solar?: string;
  disqualification_reasons?: string[];
  disqualification_notes?: string;
  replacement_requested?: boolean;
};

export async function updateLeadDisposition(
  user: SessionUser,
  leadId: string,
  input: DispositionInput,
): Promise<LeadRecord | null> {
  const existing = await getLeadForUser(user, leadId);
  if (!existing) return null;
  if (user.role === "client" && existing.company_id !== user.companyId) return null;

  if (input.status === "qualified") {
    if (!input.qualification_stage || !QUALIFICATION_STAGES.includes(input.qualification_stage as never)) {
      throw new Error("Choose a qualification stage");
    }
    const answers = (input.qualification_answers ?? []).filter((answer) =>
      QUALIFICATION_ANSWERS.includes(answer as never),
    );
    if (answers.length === 0) throw new Error("Choose how this lead qualified");
    input.qualification_answers = answers;
  }
  if (input.status === "disqualified") {
    const allowed = new Set<string>([...DISQUALIFICATION_REASONS, ...LEGACY_DISQUALIFICATION_REASONS]);
    const reasons = (input.disqualification_reasons ?? []).filter((reason) => allowed.has(reason));
    if (reasons.length === 0) throw new Error("Choose at least one disqualification reason");
    input.disqualification_reasons = reasons;
  }
  if (input.status === "new") {
    throw new Error("Leads can be updated to Qualified or Disqualified");
  }

  const appointment =
    input.appointment_date && /^\d{4}-\d{2}-\d{2}$/.test(input.appointment_date) ? input.appointment_date : null;
  const formOwnsHome = allowedChoice(input.form_owns_home, OWNS_HOME_OPTIONS, existing.form_owns_home || "", "homeowner answer");
  const formBillRange = allowedChoice(input.form_bill_range, BILL_RANGES, existing.form_bill_range || "", "monthly bill answer");
  const formSunExposure = allowedChoice(
    input.form_sun_exposure,
    SUN_EXPOSURE_OPTIONS,
    existing.form_sun_exposure || "",
    "roof sun answer",
  );
  const formCreditRange = allowedChoice(
    input.form_credit_range,
    CREDIT_RANGE_OPTIONS,
    existing.form_credit_range || "",
    "credit answer",
  );
  const formExistingSolar = allowedChoice(
    input.form_existing_solar,
    YES_NO_OPTIONS,
    existing.form_existing_solar || "",
    "existing solar answer",
  );
  const isHomeowner = formOwnsHome === "Yes" ? true : formOwnsHome === "No" ? false : existing.is_homeowner;

  await sql(
    `update leads set
       status = $2,
       qualification_stage = $3,
       verified_monthly_bill = $4,
       roof_shade_fit = $5,
       credit_financing_fit = $6,
       appointment_date = $7,
       qualification_notes = $8,
       qualification_answers = $9::jsonb,
       form_owns_home = $10,
       form_bill_range = $11,
       form_sun_exposure = $12,
       form_credit_range = $13,
       form_existing_solar = $14,
       disqualification_reasons = $15::jsonb,
       disqualification_notes = $16,
       replacement_requested = $17,
       is_homeowner = $18,
       updated_at = now()
     where id = $1 and company_id = $19`,
    [
      leadId,
      input.status,
      input.status === "qualified" ? input.qualification_stage : null,
      input.status === "qualified" ? input.verified_monthly_bill ?? existing.monthly_bill ?? null : null,
      formSunExposure.slice(0, 500),
      formCreditRange.slice(0, 500),
      input.status === "qualified" ? appointment : null,
      input.status === "qualified" ? (input.qualification_notes ?? "").slice(0, 4000) : "",
      JSON.stringify(input.status === "qualified" ? input.qualification_answers ?? [] : []),
      formOwnsHome.slice(0, 40),
      formBillRange.slice(0, 40),
      formSunExposure.slice(0, 40),
      formCreditRange.slice(0, 40),
      formExistingSolar.slice(0, 40),
      JSON.stringify(input.status === "disqualified" ? input.disqualification_reasons ?? [] : []),
      input.status === "disqualified" ? (input.disqualification_notes ?? "").slice(0, 4000) : "",
      input.status === "disqualified" ? Boolean(input.replacement_requested) : false,
      isHomeowner,
      existing.company_id,
    ],
  );

  const note = (input.status === "qualified" ? input.qualification_notes : input.disqualification_notes)?.trim() ?? "";
  const summary =
    (input.status === "qualified"
      ? `Marked Qualified · ${input.qualification_stage} · ${(input.qualification_answers ?? []).join(", ")}`
      : `Marked Disqualified · ${(input.disqualification_reasons ?? []).join(", ")}`) +
    (note ? ` · ${note.slice(0, 180)}` : "");

  await sql(
    `insert into lead_events (id, lead_id, company_id, actor_user_id, actor_label, event_type, summary, payload)
     values ($1,$2,$3,$4,$5,'disposition',$6,$7::jsonb)`,
    [
      newId(),
      leadId,
      existing.company_id,
      user.id,
      user.name,
      summary,
      JSON.stringify(input),
    ],
  );

  return getLeadForUser(user, leadId);
}

export type InboundLead = {
  full_name: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  zip: string;
  utility_provider: string;
  monthly_bill: number | null;
  is_homeowner: boolean | null;
  credit_tier: string;
  credit_notes: string;
  form_owns_home?: string;
  form_bill_range?: string;
  form_sun_exposure?: string;
  form_credit_range?: string;
  form_existing_solar?: string;
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  ad_id: string;
  creative_hook: string;
  source: string;
  submitted_at?: string;
};

export async function insertInboundLead(companyId: string, lead: InboundLead): Promise<LeadRecord> {
  const id = newId();
  const submitted = lead.submitted_at && !Number.isNaN(Date.parse(lead.submitted_at)) ? lead.submitted_at : new Date().toISOString();
  await sql(
    `insert into leads (
      id, company_id, full_name, phone, email, city, state, zip, utility_provider,
      monthly_bill, is_homeowner, credit_tier, credit_notes, submitted_at,
      campaign_name, adset_name, ad_name, ad_id, creative_hook, source, status,
      form_owns_home, form_bill_range, form_sun_exposure, form_credit_range, form_existing_solar
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,
      $10,$11,$12,$13,$14,
      $15,$16,$17,$18,$19,$20,'new',
      $21,$22,$23,$24,$25
    )`,
    [
      id,
      companyId,
      lead.full_name,
      lead.phone,
      lead.email,
      lead.city,
      lead.state,
      lead.zip,
      lead.utility_provider,
      lead.monthly_bill,
      lead.is_homeowner,
      lead.credit_tier,
      lead.credit_notes,
      submitted,
      lead.campaign_name,
      lead.adset_name,
      lead.ad_name,
      lead.ad_id,
      lead.creative_hook,
      lead.source,
      lead.form_owns_home ?? "",
      lead.form_bill_range ?? "",
      lead.form_sun_exposure ?? "",
      lead.form_credit_range ?? "",
      lead.form_existing_solar ?? "",
    ],
  );
  await sql(
    `insert into lead_events (id, lead_id, company_id, actor_label, event_type, summary, payload)
     values ($1,$2,$3,'Inbound webhook','ingested',$4,$5::jsonb)`,
    [
      newId(),
      id,
      companyId,
      `Lead received from ${lead.source || "webhook"} · ${lead.ad_name || "unattributed ad"}`,
      JSON.stringify({ ad_id: lead.ad_id, campaign_name: lead.campaign_name }),
    ],
  );
  const rows = await sql<LeadRecord>(
    `select ${LEAD_COLUMNS}
     from leads l
     join companies c on c.id = l.company_id
     where l.id = $1`,
    [id],
  );
  return normalizeLead(rows[0]);
}
