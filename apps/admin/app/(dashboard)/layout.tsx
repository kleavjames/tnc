import { redirect } from "next/navigation";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@repo/ui/components/sidebar";
import {
  AdminBreadcrumbProvider,
  AdminBreadcrumbs,
} from "../../components/admin-breadcrumbs";
import { AppSidebar } from "../../components/app-sidebar";
import { InstallPrompt } from "../../components/install-prompt";
import { ServiceWorkerRegistration } from "../../components/service-worker-registration";
import { SessionWatcher } from "../../components/session-watcher";
import { ViewerRoleProvider } from "../../components/viewer-role";
import { readSession } from "../../lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await readSession();
  if (result.status === "anonymous") {
    redirect("/");
  }
  if (result.status === "expired") {
    redirect("/api/auth/logout");
  }
  if (result.status === "unavailable") {
    throw new Error("Could not verify the session.");
  }

  return (
    <SidebarProvider>
      <SessionWatcher expiresAt={result.session.expiresAt} />
      <AppSidebar role={result.session.user.role} />
      <SidebarInset className="min-w-0 bg-card">
        <ServiceWorkerRegistration />
        <InstallPrompt />
        <AdminBreadcrumbProvider>
          <header className="flex min-h-12 min-w-0 items-center gap-2 px-4 py-2">
            <SidebarTrigger className="shrink-0" />
            <AdminBreadcrumbs />
          </header>
          <ViewerRoleProvider role={result.session.user.role}>
            {children}
          </ViewerRoleProvider>
        </AdminBreadcrumbProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
