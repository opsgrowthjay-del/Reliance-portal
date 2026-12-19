import { requireAdmin } from "@/lib/auth";
import { buildQualityReport, shiftDate, todayInBusinessTz } from "@/lib/analytics";
import { isIsoDate, isUuid, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const url = new URL(request.url);
  const preset = url.searchParams.get("range") ?? "7d";
  const today = todayInBusinessTz();
  let from = url.searchParams.get("from") ?? "";
  let to = url.searchParams.get("to") ?? "";
  if (!isIsoDate(from) || !isIsoDate(to)) {
    to = today;
    if (preset === "today") from = today;
    else if (preset === "30d") from = shiftDate(today, -29);
    else from = shiftDate(today, -6);
  }
  const clientId = url.searchParams.get("clientId") ?? "";
  const report = await buildQualityReport({ from, to }, isUuid(clientId) ? clientId : undefined);
  return json(report);
}
