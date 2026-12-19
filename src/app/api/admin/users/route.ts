import { requireAdmin } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { sql } from "@/lib/db";
import { isUuid, json, readJson } from "@/lib/http";
import { hashPassword } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  try {
    const body = (await readJson(request, 4096)) as {
      companyId?: string;
      name?: string;
      email?: string;
      password?: string;
    };
    const companyId = body.companyId ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const name = body.name?.trim() ?? "";
    if (!isUuid(companyId) || !email || !name || password.length < 10) {
      return json({ error: "Client, name, email, and a password of at least 10 characters are required" }, 400);
    }
    const company = await sql<{ id: string }>("select id from companies where id = $1", [companyId]);
    if (!company[0]) return json({ error: "Client not found" }, 404);
    const id = newId();
    await sql(
      `insert into users (id, company_id, email, password_hash, name, role)
       values ($1, $2, $3, $4, $5, 'client')`,
      [id, companyId, email, await hashPassword(password), name.slice(0, 120)],
    );
    return json({ user: { id, companyId, email, name, role: "client" } }, 201);
  } catch {
    return json({ error: "Unable to create user. The email may already be in use." }, 400);
  }
}
