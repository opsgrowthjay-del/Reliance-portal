import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid, json } from "@/lib/http";
import { insertInboundLead } from "@/lib/leads";
import type { CompanyRecord } from "@/lib/types";
import { parseInboundPayload, samplePayloadForSlug } from "@/lib/webhook";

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

  const lead = await insertInboundLead(company.id, parseInboundPayload(sample));

  return json({ ok: true, leadId: lead.id, client: company.slug }, 201);
}
