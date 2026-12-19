import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PortalApp } from "./PortalApp";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");
  return <PortalApp user={user} />;
}
