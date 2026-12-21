import { cookies } from "next/headers";
import { newId, randomToken, sha256 } from "./crypto";
import { sql } from "./db";
import { verifyPassword } from "./password";
import type { SessionUser, UserRole } from "./types";

const COOKIE = "lr_session";
const SESSION_DAYS = 14;

type UserRow = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  company_id: string | null;
  company_name: string | null;
  company_slug: string | null;
  password_hash: string;
};

function mapUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    companyId: row.company_id,
    companyName: row.company_name,
    companySlug: row.company_slug,
  };
}

const USER_SELECT = `
  select u.id, u.email, u.name, u.role, u.company_id, u.password_hash,
         c.name as company_name, c.slug as company_slug
  from users u
  left join companies c on c.id = u.company_id
`;

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const rows = await sql<UserRow>(`${USER_SELECT} where lower(u.email) = lower($1) limit 1`, [email.trim()]);
  return rows[0] ?? null;
}

export async function getSessionUserByEmail(email: string): Promise<SessionUser | null> {
  const user = await findUserByEmail(email);
  return user ? mapUser(user) : null;
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return null;
  return mapUser(user);
}

export async function createSession(userId: string): Promise<string> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)`,
    [newId(), userId, sha256(token), expires.toISOString()],
  );
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [sha256(token)]);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<UserRow>(
    `${USER_SELECT}
     join sessions s on s.user_id = u.id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`,
    [sha256(token)],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getSessionUserFromRequest(request: Request): Promise<SessionUser | null> {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)lr_session=([^;]+)/);
  const token = match?.[1] ? decodeURIComponent(match[1]) : "";
  if (!token) return null;
  const rows = await sql<UserRow>(
    `${USER_SELECT}
     join sessions s on s.user_id = u.id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`,
    [sha256(token)],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export function sessionCookie(token: string) {
  return {
    name: COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export function clearSessionCookie() {
  return {
    name: COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

export function unauthorized() {
  return Response.json({ error: "Sign in required" }, { status: 401, headers: { "cache-control": "private, no-store" } });
}

export function forbidden() {
  return Response.json({ error: "Not allowed" }, { status: 403, headers: { "cache-control": "private, no-store" } });
}

export async function requireUser(request: Request): Promise<SessionUser | Response> {
  const user = await getSessionUserFromRequest(request);
  if (!user) return unauthorized();
  return user;
}

export async function requireAdmin(request: Request): Promise<SessionUser | Response> {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (user.role !== "admin") return forbidden();
  return user;
}

export async function requireClient(request: Request): Promise<SessionUser | Response> {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (user.role !== "client" || !user.companyId) return forbidden();
  return user;
}
