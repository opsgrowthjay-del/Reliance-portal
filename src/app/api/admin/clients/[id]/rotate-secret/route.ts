import { requireAdmin } from "@/lib/auth";
import { newWebhookSecret } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isUuid, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "Client not found" }, 404);
  const secret = newWebhookSecret();
  const rows = await sql<{ id: string; slug: string; webhook_secret: string }>(
    `update companies
     set webhook_secret = $2, webhook_rotated_at = now()
     where id = $1
     returning id, slug, webhook_secret`,
    [id, secret],
  );
  if (!rows[0]) return json({ error: "Client not found" }, 404);
  return json({
    webhook_secret: rows[0].webhook_secret,
    webhook_path: `/api/webhooks/leads/${rows[0].slug}`,
  });
}
