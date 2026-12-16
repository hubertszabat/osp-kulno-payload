import type { Access, PayloadRequest } from 'payload'

export type UserRole = 'superAdmin' | 'admin' | 'contentModerator'

function readRole(user: unknown): UserRole | null {
  if (!user || typeof user !== 'object') return null
  const role = (user as { role?: unknown }).role
  if (role === 'superAdmin' || role === 'admin' || role === 'contentModerator') return role
  // Legacy accounts without role → treat as admin (sole owner safety)
  return 'admin'
}

export function isSiteAdmin(user: unknown): boolean {
  const role = readRole(user)
  return role === 'superAdmin' || role === 'admin'
}

export function isSuperAdmin(user: unknown): boolean {
  return readRole(user) === 'superAdmin'
}

export function canManageContent(user: unknown): boolean {
  const role = readRole(user)
  return role === 'superAdmin' || role === 'admin' || role === 'contentModerator'
}

/** Public read; write for content roles. */
export const publicReadContentWrite: {
  read: Access
  create: Access
  update: Access
  delete: Access
} = {
  read: () => true,
  create: ({ req: { user } }) => canManageContent(user),
  update: ({ req: { user } }) => canManageContent(user),
  delete: ({ req: { user } }) => canManageContent(user),
}

export const publicReadSiteAdminUpdate = {
  read: () => true as const,
  update: ({ req: { user } }: { req: PayloadRequest }) => isSiteAdmin(user),
}

/** Hide settings nav from content moderators. */
export const hideFromContentModerators = ({ user }: { user: unknown }): boolean =>
  !isSiteAdmin(user)
