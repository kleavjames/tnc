import { redirect } from "next/navigation";
import { can, type Resource } from "./permissions";
import { readSession, type Session } from "./session";

/** Signed-in user who can read `resource`. Redirects to the dashboard otherwise. */
export async function requirePermission(
  resource: Resource,
): Promise<Session["user"] & { canWrite: boolean }> {
  const result = await readSession();
  if (result.status !== "ok") {
    redirect("/api/auth/logout");
  }
  const { user } = result.session;
  if (!can(user.role, resource, "read")) {
    redirect("/dashboard");
  }
  return { ...user, canWrite: can(user.role, resource, "write") };
}
