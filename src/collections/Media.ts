import type { CollectionConfig } from 'payload'

import { publicReadContentWrite } from '@/access/roles'
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/revalidate'
import {
  syncMediaR2PrefixBeforeChange,
  syncMediaR2PrefixBeforeOperation,
} from '@/lib/media-r2-prefix'

export const Media: CollectionConfig = {
  slug: 'media',
  folders: true,
  labels: {
    singular: '🖼️ Plik',
    plural: '🖼️ Media',
  },
  admin: {
    group: '📝 Treść',
  },
  access: publicReadContentWrite,
  hooks: {
    beforeOperation: [syncMediaR2PrefixBeforeOperation],
    beforeChange: [syncMediaR2PrefixBeforeChange],
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    // These are not supported on Workers yet due to lack of sharp
    crop: false,
    focalPoint: false,
    skipSafeFetch: true,
  },
}
