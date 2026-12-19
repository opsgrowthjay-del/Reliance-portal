import { authenticate, createSession, sessionCookie } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { json, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await readJson(request, 1024)) as { account?: string };
    const account = DEMO_ACCOUNTS.find((item) => item.key === body.account);
    if (!account) return json({ error: "Unknown demo account" }, 400);
    const user = await authenticate(account.email, account.password);
    if (!user) return json({ error: "Demo account is not ready" }, 503);
    const token = await createSession(user.id);
    const response = json({ user });
    response.cookies.set(sessionCookie(token));
    return response;
  } catch {
    return json({ error: "Unable to start demo session" }, 400);
  }
}
