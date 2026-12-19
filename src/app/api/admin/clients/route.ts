import { requireAdmin } from "@/lib/auth";
import { newId, newWebhookSecret } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { json, readJson, slugify } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { getGlobalWebhookSecret } from "@/lib/secrets";
import type { CompanyRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const companies = await sql<
    CompanyRecord & { user_count: string; lead_count: string; pending_count: string }
  >(
    `select c.id, c.name, c.slug, c.service_area, c.webhook_secret, c.webhook_rotated_at, c.created_at,
            count(distinct u.id)::text as user_count,
            count(distinct l.id)::text as lead_count,
            count(distinct l.id) filter (where l.status = 'new')::text as pending_count
     from companies c
     left join users u on u.company_id = c.id
     left join leads l on l.company_id = c.id
     group by c.id
     order by c.name`,
  );

  const users = await sql<{ id: string; company_id: string | null; email: string; name: string; role: string }>(
    "select id, company_id, email, name, role from users order by role, email",
  );

  return json({
    companies: companies.map((company) => ({
      ...company,
      user_count: Number(company.user_count),
      lead_count: Number(company.lead_count),
      pending_count: Number(company.pending_count),
      webhook_path: `/api/webhooks/leads/${company.slug}`,
      webhook_rotated_at: new Date(String(company.webhook_rotated_at)).toISOString(),
      created_at: new Date(String(company.created_at)).toISOString(),
    })),
    users,
    globalWebhookSecret: await getGlobalWebhookSecret(),
    globalWebhookSecretSource: process.env.LEAD_RELIANCE_WEBHOOK_SECRET?.trim() ? "environment" : "generated",
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  try {
    const body = (await readJson(request, 8192)) as {
      name?: string;
      slug?: string;
      serviceArea?: string;
      userName?: string;
      email?: string;
      password?: string;
    };
    const name = body.name?.trim() ?? "";
    const slug = slugify(body.slug?.trim() || name);
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const userName = body.userName?.trim() || `${name} Lead Desk`;
    if (!name || !slug || !email || password.length < 10) {
      return json({ error: "Company name, client email, and a password of at least 10 characters are required" }, 400);
    }

    const companyId = newId();
    const secret = newWebhookSecret();
    await sql(
      `insert into companies (id, name, slug, service_area, webhook_secret)
       values ($1, $2, $3, $4, $5)`,
      [companyId, name.slice(0, 120), slug, (body.serviceArea ?? "").slice(0, 300), secret],
    );
    await sql(
      `insert into users (id, company_id, email, password_hash, name, role)
       values ($1, $2, $3, $4, $5, 'client')`,
      [newId(), companyId, email, await hashPassword(password), userName.slice(0, 120)],
    );

    return json(
      {
        company: {
          id: companyId,
          name,
          slug,
          webhook_secret: secret,
          webhook_path: `/api/webhooks/leads/${slug}`,
        },
      },
      201,
    );
  } catch (error) {
    const message = error instanceof Error && error.message.includes("unique") ? "That company slug or email already exists" : "Unable to create client";
    return json({ error: message }, 400);
  }
}
