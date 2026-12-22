import { can } from "./permissions";

export type AccessRole =
  | "superadmin"
  | "admin"
  | "coordinator"
  | "finance"
  | "editor"
  | "member";

export const ACCESS_ROLES: { value: AccessRole; label: string }[] = [
  { value: "superadmin", label: "Superadmin" },
  { value: "admin", label: "Admin" },
  { value: "coordinator", label: "Coordinator" },
  { value: "finance", label: "Finance" },
  { value: "editor", label: "Editor" },
  { value: "member", label: "Member" },
];

export const ACCESS_ROLE_DESCRIPTIONS: Record<AccessRole, string> = {
  superadmin: "All access",
  admin: "All access within church branch",
  editor: "Able to edit church contents and resources",
  coordinator: "Access to reports such as Dgroups & GLC",
  finance: "Access to financial page",
  member: "Access to its own information, Group & GLC",
};

export type Account = {
  id: string;
  username: string;
  role: AccessRole;
  createdAt: string;
  member: { id: string; name: string; membershipId: string | null } | null;
};

export function isAccessRole(value: unknown): value is AccessRole {
  return ACCESS_ROLES.some((role) => role.value === value);
}

export function accessRoleLabel(role: AccessRole): string {
  return ACCESS_ROLES.find((item) => item.value === role)?.label ?? role;
}

export function canManageAccounts(role: AccessRole | undefined): boolean {
  return can(role, "accounts", "write");
}

/** Roles the viewer may grant. Only a superadmin can grant superadmin. */
export function assignableRoles(
  viewer: AccessRole | undefined,
): typeof ACCESS_ROLES {
  return viewer === "superadmin"
    ? ACCESS_ROLES
    : ACCESS_ROLES.filter((role) => role.value !== "superadmin");
}
