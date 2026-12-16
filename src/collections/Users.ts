import type { Access, CollectionConfig, FieldAccess } from 'payload'

import {
  canManageContent,
  isSiteAdmin,
  isSuperAdmin,
  type UserRole,
} from '@/access/roles'

const usersRead: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSiteAdmin(user)) return true
  // Content moderator: only own account (password change)
  return { id: { equals: user.id } }
}

const usersCreate: Access = ({ req: { user } }) => isSiteAdmin(user)

const usersUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user)) return true
  if (isSiteAdmin(user)) {
    // Admin may edit non–super-admin users + self
    return {
      or: [{ role: { not_equals: 'superAdmin' } }, { id: { equals: user.id } }],
    }
  }
  // Content moderator: only self
  return { id: { equals: user.id } }
}

const usersDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user)) return true
  if (isSiteAdmin(user)) {
    return {
      and: [{ role: { not_equals: 'superAdmin' } }, { id: { not_equals: user.id } }],
    }
  }
  return false
}

const roleUpdateAccess: FieldAccess = ({ req: { user }, siblingData, data }) => {
  if (!isSiteAdmin(user)) return false
  const next =
    (siblingData?.role as UserRole | undefined) ?? (data?.role as UserRole | undefined)
  if (next === 'superAdmin' && !isSuperAdmin(user)) return false
  return true
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: '👤 Użytkownik',
    plural: '👤 Użytkownicy',
  },
  admin: {
    group: '⚙️ Ustawienia witryny',
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
    hidden: ({ user }) => !isSiteAdmin(user),
    description:
      'Konta do CMS. Super admin i admin widzą wszystko; moderator treści — tylko Aktualności, Galerię, Strony i Media.',
  },
  auth: true,
  access: {
    admin: ({ req: { user } }) => canManageContent(user),
    read: usersRead,
    create: usersCreate,
    update: usersUpdate,
    delete: usersDelete,
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      label: 'Rola',
      required: true,
      defaultValue: 'contentModerator',
      options: [
        {
          label: 'Super admin — pełny dostęp + zarządzanie adminami',
          value: 'superAdmin',
        },
        {
          label: 'Admin — treść i ustawienia witryny',
          value: 'admin',
        },
        {
          label: 'Moderator treści — aktualności, galeria, strony, media',
          value: 'contentModerator',
        },
      ],
      access: {
        create: roleUpdateAccess,
        update: roleUpdateAccess,
      },
      admin: {
        position: 'sidebar',
        description:
          'Moderator treści nie widzi Menu, SEO ani nagłówka/stopki. Tylko super admin może nadawać rolę Super admin.',
      },
    },
  ],
}
