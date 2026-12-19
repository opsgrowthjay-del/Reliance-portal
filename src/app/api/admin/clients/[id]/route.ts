import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid, json } from "@/lib/http";
import type { CompanyRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "Client not found" }, 404);
  const rows = await sql<CompanyRecord>(
    "select id, name, slug, service_area, webhook_secret, webhook_rotated_at, created_at from companies where id = $1",
    [id],
  );
  if (!rows[0]) return json({ error: "Client not found" }, 404);
  const users = await sql<{ id: string; email: string; name: string }>(
    "select id, email, name from users where company_id = $1 order by email",
    [id],
  );
  return json({
    company: { ...rows[0], webhook_path: `/api/webhooks/leads/${rows[0].slug}` },
    users,
  });
}
