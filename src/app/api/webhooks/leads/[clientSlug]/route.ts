import { sql } from "@/lib/db";
import { json, readJson } from "@/lib/http";
import { insertInboundLead } from "@/lib/leads";
import { getGlobalWebhookSecret, readWebhookCredential } from "@/lib/secrets";
import { secretsEqual } from "@/lib/crypto";
import { parseInboundPayload } from "@/lib/webhook";
import type { CompanyRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ clientSlug: string }> }) {
  const { clientSlug } = await context.params;
  if (!/^[a-z0-9-]{2,60}$/.test(clientSlug)) {
    return json({ error: "Unknown client webhook" }, 404);
  }

  const credential = readWebhookCredential(request);
  if (!credential) return json({ error: "Webhook secret required" }, 401);

  const companies = await sql<CompanyRecord>(
    "select id, name, slug, service_area, webhook_secret, webhook_rotated_at, created_at from companies where slug = $1 limit 1",
    [clientSlug],
  );
  const company = companies[0];
  if (!company) return json({ error: "Unknown client webhook" }, 404);

  const globalSecret = await getGlobalWebhookSecret();
  const authorized =
    secretsEqual(credential, company.webhook_secret) || secretsEqual(credential, globalSecret);
  if (!authorized) return json({ error: "Invalid webhook secret" }, 401);

  try {
    const payload = parseInboundPayload(await readJson(request));
    const lead = await insertInboundLead(company.id, payload);
    return json(
      {
        ok: true,
        leadId: lead.id,
        client: company.slug,
        status: lead.status,
      },
      201,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid lead payload";
    return json({ error: message }, 400);
  }
}
