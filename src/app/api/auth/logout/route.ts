import { clearSessionCookie, destroySession } from "@/lib/auth";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)lr_session=([^;]+)/);
  const token = match?.[1] ? decodeURIComponent(match[1]) : undefined;
  await destroySession(token);
  const response = json({ ok: true });
  response.cookies.set(clearSessionCookie());
  return response;
}
