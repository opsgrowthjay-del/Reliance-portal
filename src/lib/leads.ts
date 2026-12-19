import { DISQUALIFICATION_REASONS, QUALIFICATION_STAGES, type LeadStatus } from "./constants";
import { newId } from "./crypto";
import { sql } from "./db";
import type { LeadEvent, LeadRecord, SessionUser } from "./types";

const LEAD_COLUMNS = `
  l.id, l.company_id, c.name as company_name, l.full_name, l.phone, l.email, l.city, l.state, l.zip,
  l.utility_provider, l.monthly_bill, l.is_homeowner, l.credit_tier, l.credit_notes, l.submitted_at,
  l.campaign_name, l.adset_name, l.ad_name, l.ad_id, l.creative_hook, l.source, l.status,
  l.qualification_stage, l.verified_monthly_bill, l.roof_shade_fit, l.credit_financing_fit,
  l.appointment_date, l.qualification_notes, l.disqualification_reasons, l.disqualification_notes,
  l.replacement_requested, l.created_at, l.updated_at
`;

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function normalizeLead(row: LeadRecord): LeadRecord {
  const reasons = row.disqualification_reasons;
  return {
    ...row,
    disqualification_reasons: Array.isArray(reasons) ? reasons : [],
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
  }
  if (input.status === "disqualified") {
    const reasons = (input.disqualification_reasons ?? []).filter((reason) =>
      DISQUALIFICATION_REASONS.includes(reason as never),
    );
    if (reasons.length === 0) throw new Error("Choose at least one disqualification reason");
    input.disqualification_reasons = reasons;
  }
  if (input.status === "new") {
    throw new Error("Leads can be updated to Qualified or Disqualified");
  }

  const appointment =
    input.appointment_date && /^\d{4}-\d{2}-\d{2}$/.test(input.appointment_date) ? input.appointment_date : null;

  await sql(
    `update leads set
       status = $2,
       qualification_stage = $3,
       verified_monthly_bill = $4,
       roof_shade_fit = $5,
       credit_financing_fit = $6,
       appointment_date = $7,
       qualification_notes = $8,
       disqualification_reasons = $9::jsonb,
       disqualification_notes = $10,
       replacement_requested = $11,
       updated_at = now()
     where id = $1 and company_id = $12`,
    [
      leadId,
      input.status,
      input.status === "qualified" ? input.qualification_stage : null,
      input.status === "qualified" ? input.verified_monthly_bill ?? null : null,
      input.status === "qualified" ? (input.roof_shade_fit ?? "").slice(0, 500) : "",
      input.status === "qualified" ? (input.credit_financing_fit ?? "").slice(0, 500) : "",
      input.status === "qualified" ? appointment : null,
      input.status === "qualified" ? (input.qualification_notes ?? "").slice(0, 4000) : "",
      JSON.stringify(input.status === "disqualified" ? input.disqualification_reasons ?? [] : []),
      input.status === "disqualified" ? (input.disqualification_notes ?? "").slice(0, 4000) : "",
      input.status === "disqualified" ? Boolean(input.replacement_requested) : false,
      existing.company_id,
    ],
  );

  const note = (input.status === "qualified" ? input.qualification_notes : input.disqualification_notes)?.trim() ?? "";
  const summary =
    (input.status === "qualified"
      ? `Marked Qualified · ${input.qualification_stage}`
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
      campaign_name, adset_name, ad_name, ad_id, creative_hook, source, status
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,
      $10,$11,$12,$13,$14,
      $15,$16,$17,$18,$19,$20,'new'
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
