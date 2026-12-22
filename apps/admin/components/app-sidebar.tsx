"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileTextIcon,
  FolderIcon,
  LayoutDashboardIcon,
  LayersIcon,
  LogOutIcon,
  SparklesIcon,
  UserIcon,
  LibraryBigIcon,
  UserGroupIcon,
  TicketIcon,
  ClipboardListIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@repo/ui/components/sidebar";
import { cn } from "@repo/ui/lib/utils";
import { BrandMark } from "./brand-mark";

function sidebarNavItemClassName(isActive: boolean) {
  return cn(
    "rounded-md px-2 py-2.5 transition-colors group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0",
    isActive
      ? "bg-sidebar-primary text-sidebar-primary-foreground"
      : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  );
}

const sidebarNavButtonClassName =
  "h-8 min-h-8 items-center bg-transparent p-0 shadow-none hover:bg-transparent active:bg-transparent data-active:bg-transparent data-active:font-medium data-active:text-inherit hover:text-inherit";

const sidebarProfileButtonClassName =
  "h-auto min-h-0 items-center gap-2.5 bg-transparent p-0 shadow-none hover:bg-transparent active:bg-transparent hover:text-inherit";

const contentItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Resources", href: "/resources", icon: FileTextIcon },
  { title: "Contents", href: "/contents", icon: LayersIcon },
  { title: "Members", href: "/members", icon: UserIcon },
  { title: "GLC", href: "/glc", icon: LibraryBigIcon },
  { title: "DGroups", href: "/dgroups", icon: UserGroupIcon },
  { title: "BNDC", href: "/bndc", icon: TicketIcon },
  { title: "Pending actions", href: "/pending-actions", icon: ClipboardListIcon },
  // { title: "Media library", href: "/media", icon: FolderIcon },
] as const;

const churchItems = [
  { title: "Settings", href: "/settings", icon: SparklesIcon },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    void fetch("/api/reports/roster-requests")
      .then(async (response) => {
        if (!response.ok) {
          return;
        }
        const body: unknown = await response.json();
        if (!cancelled && Array.isArray(body)) {
          setPendingCount(body.length);
        }
      })
      .catch(() => {
        // Keep the last known count if the list cannot be loaded.
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
        <Link
          href="/articles"
          className="px-2 py-1.5 group-data-[collapsible=icon]:px-0"
        >
          <BrandMark className="group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:[&>div]:hidden" />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-1 group-data-[collapsible=icon]:px-0">
              {contentItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <SidebarMenuItem
                    key={item.href}
                    className={sidebarNavItemClassName(isActive)}
                  >
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={sidebarNavButtonClassName}
                    >
                      <item.icon />
                      <span className="font-semibold">{item.title}</span>
                    </SidebarMenuButton>
                    {item.href === "/pending-actions" && pendingCount > 0 ? (
                      <SidebarMenuBadge className="top-1/2! -translate-y-1/2! right-2 bg-sidebar-accent text-sidebar-accent-foreground">
                        {pendingCount}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Church</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-1 group-data-[collapsible=icon]:px-0">
              {churchItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <SidebarMenuItem
                    key={item.href}
                    className={sidebarNavItemClassName(isActive)}
                  >
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={sidebarNavButtonClassName}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <SidebarMenu className="px-1 group-data-[collapsible=icon]:px-0">
          {/* <SidebarMenuItem className={sidebarNavItemClassName(false)}>
            <SidebarMenuButton className={sidebarProfileButtonClassName}>
              <Avatar className="shrink-0">
                <AvatarFallback>MS</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-none">
                <span className="truncate text-sm font-medium">
                  Maria Santos
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  Media team
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem> */}
          <SidebarMenuItem className={sidebarNavItemClassName(false)}>
            <SidebarMenuButton
              tooltip="Log out"
              render={<Link href="/api/auth/logout" prefetch={false} />}
              className={sidebarNavButtonClassName}
            >
              <LogOutIcon />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
