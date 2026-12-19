import { requireUser } from "@/lib/auth";
import { isIsoDate, json } from "@/lib/http";
import { listLeads } from "@/lib/leads";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const companyId = user.role === "admin" ? url.searchParams.get("companyId") ?? undefined : undefined;
  const leads = await listLeads(user, {
    status: url.searchParams.get("status") ?? "all",
    q: url.searchParams.get("q") ?? "",
    from: isIsoDate(from) ? from : undefined,
    to: isIsoDate(to) ? to : undefined,
    companyId,
  });
  return json({ leads });
}
