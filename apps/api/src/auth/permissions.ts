import type { AccessRole } from '../generated/prisma/client.js';
import type { AuthUser } from './auth.service.js';

export const RESOURCES = [
  'dashboard',
  'content',
  'members',
  'pendingActions',
  'dgroups',
  'glc',
  'bndc',
  'accounts',
] as const;

export type Resource = (typeof RESOURCES)[number];
export type AccessMode = 'read' | 'write';

const ALL_WRITE = Object.fromEntries(
  RESOURCES.map((resource) => [resource, 'write']),
) as Record<Resource, AccessMode>;

const ALL_READ = Object.fromEntries(
  RESOURCES.map((resource) => [resource, 'read']),
) as Record<Resource, AccessMode>;

/** Highest access each role has per resource. A missing entry means no access. */
const MATRIX: Record<AccessRole, Partial<Record<Resource, AccessMode>>> = {
  superadmin: ALL_WRITE,
  admin: { ...ALL_WRITE, bndc: undefined },
  coordinator: {
    dashboard: 'read',
    members: 'write',
    dgroups: 'write',
    glc: 'write',
  },
  editor: { dashboard: 'read', content: 'write' },
  finance: { ...ALL_READ, bndc: undefined },
  member: {},
};

export function can(
  role: AccessRole,
  resource: Resource,
  mode: AccessMode,
): boolean {
  const granted = MATRIX[role][resource];
  if (!granted) {
    return false;
  }
  return mode === 'read' || granted === 'write';
}

/** Branch the user is limited to. `undefined` means every branch. */
export function branchScope(user: AuthUser): string | undefined {
  if (user.role === 'superadmin') {
    return undefined;
  }
  if (!user.branchId) {
    throw new Error('Non-superadmin session without a branch');
  }
  return user.branchId;
}
