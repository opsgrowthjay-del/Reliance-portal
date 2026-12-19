import { authenticate, createSession, sessionCookie } from "@/lib/auth";
import { json, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await readJson(request, 4096)) as { email?: string; password?: string };
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";
    if (!email || !password || email.length > 160 || password.length > 200) {
      return json({ error: "Email and password are required" }, 400);
    }
    const user = await authenticate(email, password);
    if (!user) return json({ error: "Invalid email or password" }, 401);
    const token = await createSession(user.id);
    const response = json({ user });
    response.cookies.set(sessionCookie(token));
    return response;
  } catch {
    return json({ error: "Unable to sign in" }, 400);
  }
}
