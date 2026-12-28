"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRightIcon,
  LayersIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  LogOutIcon,
  SparklesIcon,
  TicketIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
} from "@repo/ui/components/sidebar";
import type { AccessRole } from "../lib/accounts";
import { can, pageResource } from "../lib/permissions";
import { BrandMark } from "./brand-mark";

type NavLink = { title: string; href: string; icon: LucideIcon };
type NavSection = {
  title: string;
  icon: LucideIcon;
  items: { title: string; href: string }[];
};
type NavGroup = { label?: string; items: (NavLink | NavSection)[] };

const PENDING_ACTIONS_HREF = "/pending-actions";

const activePrimaryClassName =
  "data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground data-active:active:bg-sidebar-primary data-active:active:text-sidebar-primary-foreground";

const menuButtonClassName = `h-10 ${activePrimaryClassName}`;
const subButtonClassName = `h-9 ${activePrimaryClassName}`;

const navGroups: NavGroup[] = [
  {
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
      {
        title: "Content",
        icon: LayersIcon,
        items: [
          { title: "Resources", href: "/resources" },
          { title: "Contents", href: "/contents" },
          { title: "Media library", href: "/media" },
        ],
      },
      {
        title: "Membership",
        icon: UsersIcon,
        items: [
          { title: "Members", href: "/members" },
          { title: "Pending actions", href: PENDING_ACTIONS_HREF },
        ],
      },
      {
        title: "Reports",
        icon: LibraryBigIcon,
        items: [
          { title: "GLC", href: "/glc" },
          { title: "DGroups", href: "/dgroups" },
        ],
      },
      {
        title: "BNDC",
        icon: TicketIcon,
        items: [{ title: "Confirmed slots", href: "/bndc/confirmed-slots" }],
      },
    ],
  },
  {
    label: "Profile",
    items: [{ title: "Settings", href: "/settings", icon: SparklesIcon }],
  },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function canOpen(role: AccessRole, href: string) {
  const resource = pageResource(href);
  return resource === null || can(role, resource, "read");
}

function visibleNavGroups(role: AccessRole): NavGroup[] {
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): (NavLink | NavSection)[] => {
        if (!("items" in item)) {
          return canOpen(role, item.href) ? [item] : [];
        }
        const items = item.items.filter((sub) => canOpen(role, sub.href));
        return items.length > 0 ? [{ ...item, items }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
}

export function AppSidebar({ role }: { role: AccessRole }) {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = React.useState(0);
  const groups = React.useMemo(() => visibleNavGroups(role), [role]);
  const canSeePending = can(role, "pendingActions", "read");

  React.useEffect(() => {
    if (!canSeePending) {
      return;
    }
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
  }, [pathname, canSeePending]);

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
        <Link
          href="/dashboard"
          className="px-2 py-1.5 group-data-[collapsible=icon]:px-0"
        >
          <BrandMark className="group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:[&>div]:hidden" />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label ?? "main"}>
            {group.label ? (
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            ) : null}
            <SidebarMenu className="gap-2">
              {group.items.map((item) =>
                "items" in item ? (
                  <Collapsible
                    key={item.title}
                    defaultOpen={item.items.some((sub) =>
                      isActivePath(pathname, sub.href),
                    )}
                    className="group/collapsible"
                    render={<SidebarMenuItem />}
                  >
                    <CollapsibleTrigger
                      render={
                        <SidebarMenuButton
                          tooltip={item.title}
                          className={menuButtonClassName}
                        />
                      }
                    >
                      <item.icon />
                      <span>{item.title}</span>
                      <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="mt-2 gap-2">
                        {item.items.map((sub) => (
                          <SidebarMenuSubItem key={sub.href}>
                            <SidebarMenuSubButton
                              className={subButtonClassName}
                              isActive={isActivePath(pathname, sub.href)}
                              render={<Link href={sub.href} />}
                            >
                              <span>{sub.title}</span>
                            </SidebarMenuSubButton>
                            {sub.href === PENDING_ACTIONS_HREF &&
                            pendingCount > 0 ? (
                              <SidebarMenuBadge className="top-1/2 -translate-y-1/2">
                                {pendingCount}
                              </SidebarMenuBadge>
                            ) : null}
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActivePath(pathname, item.href)}
                      tooltip={item.title}
                      className={menuButtonClassName}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Log out"
              className={menuButtonClassName}
              render={<Link href="/api/auth/logout" prefetch={false} />}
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
