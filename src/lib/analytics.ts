import { BUSINESS_TIMEZONE } from "./constants";
import { sql } from "./db";
import type { LeadRecord } from "./types";

export type DateRange = { from: string; to: string };

type LeadRow = LeadRecord & { company_name: string };

function rate(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function reasonsOf(lead: LeadRow): string[] {
  return Array.isArray(lead.disqualification_reasons) ? lead.disqualification_reasons : [];
}

export function todayInBusinessTz(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export async function loadLeadsInRange(range: DateRange, companyId?: string): Promise<LeadRow[]> {
  const params: unknown[] = [range.from, range.to];
  let scope = "";
  if (companyId) {
    params.push(companyId);
    scope = "and l.company_id = $3";
  }
  const rows = await sql<LeadRow>(
    `select l.*, c.name as company_name
     from leads l
     join companies c on c.id = l.company_id
     where (l.submitted_at at time zone 'America/New_York')::date >= $1::date
       and (l.submitted_at at time zone 'America/New_York')::date <= $2::date
       ${scope}
     order by l.submitted_at desc`,
    params,
  );
  return rows.map((row) => ({
    ...row,
    disqualification_reasons: Array.isArray(row.disqualification_reasons) ? row.disqualification_reasons : [],
  }));
}

function summarizeLeads(leads: LeadRow[]) {
  const total = leads.length;
  const qualified = leads.filter((lead) => lead.status === "qualified").length;
  const disqualified = leads.filter((lead) => lead.status === "disqualified").length;
  const pending = leads.filter((lead) => lead.status === "new").length;

  const reasonCounts = new Map<string, number>();
  for (const lead of leads) {
    for (const reason of reasonsOf(lead)) {
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    }
  }

  const ads = new Map<
    string,
    {
      campaign_name: string;
      adset_name: string;
      ad_name: string;
      ad_id: string;
      creative_hook: string;
      leads: number;
      qualified: number;
      disqualified: number;
      pending: number;
      reasons: Map<string, number>;
    }
  >();

  for (const lead of leads) {
    const key = `${lead.campaign_name}||${lead.adset_name}||${lead.ad_name}||${lead.ad_id}`;
    const current = ads.get(key) ?? {
      campaign_name: lead.campaign_name || "Unattributed campaign",
      adset_name: lead.adset_name || "Unattributed ad set",
      ad_name: lead.ad_name || "Unattributed ad",
      ad_id: lead.ad_id,
      creative_hook: lead.creative_hook,
      leads: 0,
      qualified: 0,
      disqualified: 0,
      pending: 0,
      reasons: new Map<string, number>(),
    };
    current.leads += 1;
    if (lead.status === "qualified") current.qualified += 1;
    if (lead.status === "disqualified") current.disqualified += 1;
    if (lead.status === "new") current.pending += 1;
    for (const reason of reasonsOf(lead)) {
      current.reasons.set(reason, (current.reasons.get(reason) ?? 0) + 1);
    }
    ads.set(key, current);
  }

  return {
    totals: {
      leads: total,
      qualified,
      qualifiedRate: rate(qualified, total),
      disqualified,
      disqualifiedRate: rate(disqualified, total),
      pending,
    },
    disqualificationReasons: [...reasonCounts.entries()]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count),
    ads: [...ads.values()]
      .map((ad) => ({
        campaign_name: ad.campaign_name,
        adset_name: ad.adset_name,
        ad_name: ad.ad_name,
        ad_id: ad.ad_id,
        creative_hook: ad.creative_hook,
        leads: ad.leads,
        qualified: ad.qualified,
        disqualified: ad.disqualified,
        pending: ad.pending,
        qualifiedRate: rate(ad.qualified, ad.leads),
        topDisqualificationReasons: [...ad.reasons.entries()]
          .map(([reason, count]) => ({ reason, count }))
          .sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => b.leads - a.leads),
    feedbackNotes: leads
      .filter((lead) => lead.qualification_notes || lead.disqualification_notes || lead.credit_notes)
      .map((lead) => ({
        leadId: lead.id,
        name: lead.full_name,
        status: lead.status,
        stage: lead.qualification_stage,
        ad_name: lead.ad_name,
        campaign_name: lead.campaign_name,
        notes: lead.qualification_notes || lead.disqualification_notes || lead.credit_notes,
        replacement_requested: lead.replacement_requested,
        submitted_at: new Date(String(lead.submitted_at)).toISOString(),
      })),
  };
}

function buildSignals(
  clientName: string,
  summary: ReturnType<typeof summarizeLeads>,
): { working: string[]; needsFixing: string[] } {
  const working: string[] = [];
  const needsFixing: string[] = [];

  const strongAds = summary.ads.filter((ad) => ad.qualified >= 1 && ad.qualifiedRate >= 50);
  for (const ad of strongAds.slice(0, 3)) {
    working.push(
      `${ad.ad_name} in ${ad.campaign_name} is producing qualified ${clientName} leads (${ad.qualified} of ${ad.leads}, ${ad.qualifiedRate}%). Keep the hook: "${ad.creative_hook || ad.ad_name}".`,
    );
  }

  const weakAds = summary.ads.filter((ad) => ad.disqualified >= 2 || (ad.leads >= 2 && ad.qualified === 0 && ad.pending === 0));
  for (const ad of weakAds.slice(0, 3)) {
    const top = ad.topDisqualificationReasons[0];
    needsFixing.push(
      `${ad.ad_name} is driving ${ad.disqualified} disqualified lead${ad.disqualified === 1 ? "" : "s"}${top ? `, mostly "${top.reason}"` : ""}. Tighten targeting or rewrite the promise on this creative.`,
    );
  }

  const homeowner = summary.disqualificationReasons.find((item) => item.reason === "Not the homeowner");
  if (homeowner && homeowner.count > 0) {
    needsFixing.push(
      `${homeowner.count} ${clientName} lead${homeowner.count === 1 ? " was" : "s were"} not the homeowner. Add homeowner language to the primary text and exclude renter-heavy placements.`,
    );
  }
  const lowBill = summary.disqualificationReasons.find((item) => item.reason === "Low energy bill");
  if (lowBill && lowBill.count > 0) {
    needsFixing.push(
      `${lowBill.count} ${clientName} lead${lowBill.count === 1 ? " had" : "s had"} a low energy bill. Raise the bill qualifier on the form and call out the minimum bill in the ad.`,
    );
  }
  const shaded = summary.disqualificationReasons.find((item) => item.reason === "Mostly shaded roof" || item.reason === "Shaded / roof issue");
  if (shaded && shaded.count > 0) {
    needsFixing.push(
      `${shaded.count} ${clientName} lead${shaded.count === 1 ? " had" : "s had"} a mostly shaded roof. Ask the roof-sun question earlier and exclude heavily shaded areas from the creative promise.`,
    );
  }
  const credit = summary.disqualificationReasons.find(
    (item) => item.reason === "Credit didn't qualify" || item.reason === "Low credit / didn't qualify",
  );
  if (credit && credit.count > 0) {
    needsFixing.push(
      `${credit.count} ${clientName} lead${credit.count === 1 ? " did" : "s did"} not meet the credit floor. Keep the credit question on the form and avoid $0-down language that pulls weaker credit.`,
    );
  }
  const badPhone = summary.disqualificationReasons.find((item) => item.reason === "Invalid phone number");
  if (badPhone && badPhone.count > 0) {
    needsFixing.push(
      `${badPhone.count} invalid phone number${badPhone.count === 1 ? "" : "s"} came through. Add a phone confirmation step on the instant form.`,
    );
  }
  const area = summary.disqualificationReasons.find((item) => item.reason === "Out of service area");
  if (area && area.count > 0) {
    needsFixing.push(
      `${area.count} lead${area.count === 1 ? " is" : "s are"} outside the service area. Narrow geo targeting to the installer's counties.`,
    );
  }
  if (summary.totals.pending > 0) {
    needsFixing.push(
      `${summary.totals.pending} lead${summary.totals.pending === 1 ? " is" : "s are"} still unreviewed. Same-day disposition keeps replacement reviews and creative feedback accurate.`,
    );
  }
  if (working.length === 0 && summary.totals.qualified > 0) {
    working.push(`${clientName} qualified ${summary.totals.qualified} lead${summary.totals.qualified === 1 ? "" : "s"} in this range.`);
  }
  if (working.length === 0) {
    working.push(`No qualified ${clientName} leads in this range yet. Review pending leads before changing spend.`);
  }
  if (needsFixing.length === 0) {
    needsFixing.push(`No major quality issues stood out for ${clientName} in this range.`);
  }
  return { working, needsFixing };
}

export async function buildQualityReport(range: DateRange, companyId?: string) {
  const companies = await sql<{ id: string; name: string; slug: string }>(
    companyId
      ? "select id, name, slug from companies where id = $1 order by name"
      : "select id, name, slug from companies order by name",
    companyId ? [companyId] : [],
  );
  const leads = await loadLeadsInRange(range, companyId);
  const overall = summarizeLeads(leads);

  const clients = companies.map((company) => {
    const clientLeads = leads.filter((lead) => lead.company_id === company.id);
    const summary = summarizeLeads(clientLeads);
    return {
      clientId: company.id,
      clientName: company.name,
      slug: company.slug,
      ...summary,
      signals: buildSignals(company.name, summary),
    };
  });

  return {
    timezone: BUSINESS_TIMEZONE,
    range,
    generatedAt: new Date().toISOString(),
    totals: overall.totals,
    disqualificationReasons: overall.disqualificationReasons,
    ads: overall.ads,
    clients,
  };
}

export async function buildDailySummary(date: string, companyId?: string) {
  const report = await buildQualityReport({ from: date, to: date }, companyId);
  return {
    date,
    timezone: report.timezone,
    generatedAt: report.generatedAt,
    totals: report.totals,
    clients: report.clients.map((client) => ({
      clientId: client.clientId,
      clientName: client.clientName,
      slug: client.slug,
      totals: client.totals,
      qualificationRate: client.totals.qualifiedRate,
      disqualificationReasons: client.disqualificationReasons,
      ads: client.ads,
      feedbackNotes: client.feedbackNotes,
      signals: client.signals,
    })),
  };
}
