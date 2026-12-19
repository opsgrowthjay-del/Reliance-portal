import { getSessionUserFromRequest } from "@/lib/auth";
import { buildDailySummary, todayInBusinessTz } from "@/lib/analytics";
import { secretsEqual } from "@/lib/crypto";
import { isIsoDate, isUuid, json } from "@/lib/http";
import { getGlobalWebhookSecret, readAdminApiCredential } from "@/lib/secrets";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUserFromRequest(request);
  const credential = readAdminApiCredential(request);
  let allowed = user?.role === "admin";
  if (!allowed && credential) {
    const secret = await getGlobalWebhookSecret();
    allowed = secretsEqual(credential, secret);
  }
  if (!allowed) {
    return json({ error: "Admin session or admin API secret required" }, user ? 403 : 401);
  }

  const url = new URL(request.url);
  const date = url.searchParams.get("date") || todayInBusinessTz();
  if (!isIsoDate(date)) return json({ error: "date must be YYYY-MM-DD" }, 400);
  const clientId = url.searchParams.get("clientId") ?? "";
  if (clientId && !isUuid(clientId)) return json({ error: "clientId must be a UUID" }, 400);

  const summary = await buildDailySummary(date, clientId || undefined);
  return json(summary);
}
