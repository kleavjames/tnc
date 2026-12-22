export type AccessRole =
  | "superadmin"
  | "admin"
  | "coordinator"
  | "finance"
  | "manager";

export const ACCESS_ROLES: { value: AccessRole; label: string }[] = [
  { value: "superadmin", label: "Superadmin" },
  { value: "admin", label: "Admin" },
  { value: "coordinator", label: "Coordinator" },
  { value: "finance", label: "Finance" },
  { value: "manager", label: "Manager" },
];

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
  return role === "superadmin" || role === "admin";
}

/** Roles the viewer may grant. Only a superadmin can grant superadmin. */
export function assignableRoles(
  viewer: AccessRole | undefined,
): typeof ACCESS_ROLES {
  return viewer === "superadmin"
    ? ACCESS_ROLES
    : ACCESS_ROLES.filter((role) => role.value !== "superadmin");
}
