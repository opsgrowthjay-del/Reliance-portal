import { newWebhookSecret } from "./crypto";
import { sql } from "./db";

export async function getGlobalWebhookSecret(): Promise<string> {
  const fromEnv = process.env.LEAD_RELIANCE_WEBHOOK_SECRET?.trim() ?? "";
  if (fromEnv !== "") return fromEnv;
  const rows = await sql<{ value: string }>("select value from app_settings where key = $1", [
    "global_webhook_secret",
  ]);
  if (rows[0]?.value) return rows[0].value;
  const generated = newWebhookSecret();
  await sql(
    `insert into app_settings (key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    ["global_webhook_secret", generated],
  );
  return generated;
}

export function readWebhookCredential(request: Request): string {
  const headerSecret = request.headers.get("x-webhook-secret")?.trim() ?? "";
  if (headerSecret) return headerSecret;
  const auth = request.headers.get("authorization")?.trim() ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return "";
}

export function readAdminApiCredential(request: Request): string {
  const headerSecret = request.headers.get("x-admin-secret")?.trim() ?? "";
  if (headerSecret) return headerSecret;
  const auth = request.headers.get("authorization")?.trim() ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return "";
}
