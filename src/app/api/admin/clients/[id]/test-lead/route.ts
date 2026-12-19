import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid, json } from "@/lib/http";
import { insertInboundLead } from "@/lib/leads";
import type { CompanyRecord } from "@/lib/types";
import { samplePayloadForSlug } from "@/lib/webhook";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "Client not found" }, 404);
  const rows = await sql<CompanyRecord>(
    "select id, name, slug, service_area, webhook_secret, webhook_rotated_at, created_at from companies where id = $1",
    [id],
  );
  const company = rows[0];
  if (!company) return json({ error: "Client not found" }, 404);

  const base = samplePayloadForSlug(company.slug);
  const sample = {
    ...base,
    full_name: `${base.full_name} Test`,
    email: `test.${Date.now()}@example.com`,
    notes: `Admin test lead for ${company.name}`,
    source: "admin-test",
  };

  const lead = await insertInboundLead(company.id, {
    full_name: sample.full_name,
    phone: sample.phone,
    email: sample.email,
    city: sample.city,
    state: sample.state,
    zip: sample.postal_code,
    utility_provider: sample.utility_provider,
    monthly_bill: sample.monthly_electric_bill,
    is_homeowner: true,
    credit_tier: sample.credit_tier,
    credit_notes: sample.notes,
    campaign_name: sample.campaign_name,
    adset_name: sample.adset_name,
    ad_name: sample.ad_name,
    ad_id: sample.ad_id,
    creative_hook: sample.creative_hook,
    source: sample.source,
  });

  return json({ ok: true, leadId: lead.id, client: company.slug }, 201);
}
