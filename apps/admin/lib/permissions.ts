import type { AccessRole } from "./accounts";

/** Mirrors apps/api/src/auth/permissions.ts. The API is the source of truth. */
export const RESOURCES = [
  "dashboard",
  "content",
  "members",
  "pendingActions",
  "dgroups",
  "glc",
  "bndc",
  "accounts",
] as const;

export type Resource = (typeof RESOURCES)[number];
export type AccessMode = "read" | "write";

const ALL_WRITE = Object.fromEntries(
  RESOURCES.map((resource) => [resource, "write"]),
) as Record<Resource, AccessMode>;

const ALL_READ = Object.fromEntries(
  RESOURCES.map((resource) => [resource, "read"]),
) as Record<Resource, AccessMode>;

const MATRIX: Record<AccessRole, Partial<Record<Resource, AccessMode>>> = {
  superadmin: ALL_WRITE,
  admin: { ...ALL_WRITE, bndc: undefined },
  coordinator: {
    dashboard: "read",
    members: "write",
    dgroups: "write",
    glc: "write",
  },
  editor: { dashboard: "read", content: "write" },
  finance: { ...ALL_READ, bndc: undefined },
  member: {},
};

export function can(
  role: AccessRole | undefined,
  resource: Resource,
  mode: AccessMode,
): boolean {
  const granted = role ? MATRIX[role][resource] : undefined;
  if (!granted) {
    return false;
  }
  return mode === "read" || granted === "write";
}

/** Resource behind each admin page path. Paths not listed are open to every signed-in user. */
const PAGE_RESOURCES: [prefix: string, resource: Resource][] = [
  ["/dashboard", "dashboard"],
  ["/resources", "content"],
  ["/contents", "content"],
  ["/media", "content"],
  ["/members", "members"],
  ["/pending-actions", "pendingActions"],
  ["/dgroups", "dgroups"],
  ["/report", "dgroups"],
  ["/glc", "glc"],
  ["/bndc", "bndc"],
];

export function pageResource(pathname: string): Resource | null {
  const match = PAGE_RESOURCES.find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match ? match[1] : null;
}
