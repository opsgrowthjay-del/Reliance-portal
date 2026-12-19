import { requireUser } from "@/lib/auth";
import { isUuid, json, readJson } from "@/lib/http";
import { getLeadEvents, getLeadForUser, updateLeadDisposition, type DispositionInput } from "@/lib/leads";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "Lead not found" }, 404);
  const lead = await getLeadForUser(user, id);
  if (!lead) return json({ error: "Lead not found" }, 404);
  const events = await getLeadEvents(user, id);
  return json({ lead, events });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "Lead not found" }, 404);
  try {
    const body = (await readJson(request, 16384)) as DispositionInput;
    if (body.status !== "qualified" && body.status !== "disqualified") {
      return json({ error: "Status must be qualified or disqualified" }, 400);
    }
    const lead = await updateLeadDisposition(user, id, body);
    if (!lead) return json({ error: "Lead not found" }, 404);
    const events = await getLeadEvents(user, id);
    return json({ lead, events });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update lead";
    return json({ error: message }, 400);
  }
}
