import fs from 'fs'
import path from 'path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { s3Storage } from '@payloadcms/storage-s3'
import { r2Storage } from '@payloadcms/storage-r2'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Albums } from './collections/Albums'
import { MenuItems } from './collections/MenuItems'
import { Site } from './globals/Site'
import { Seo } from './globals/Seo'
import { Tools } from './globals/Tools'
import { migrations } from './migrations'
import { MEDIA_R2_DOMAIN_PREFIX } from './lib/media-r2-prefix'
import { getAlbumURL, getPageURL, getPostURL, SITE_URL } from './lib/site'
import { isSiteAdmin } from './access/roles'
import { purgeFrontCache } from './lib/revalidate'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const realpath = (value: string) => {
  try {
    return fs.existsSync(value) ? fs.realpathSync(value) : undefined
  } catch {
    return undefined
  }
}

const isCLI = process.argv.some((value) => {
  const resolved = realpath(value)
  if (!resolved) return false
  return (
    resolved.endsWith(path.join('payload', 'bin.js')) ||
    resolved.endsWith(path.join('next', 'dist', 'bin', 'next'))
  )
})
const isProduction = process.env.NODE_ENV === 'production'

/** Northflank / Node: Postgres + R2 via S3 API */
const usePostgres = Boolean(process.env.DATABASE_URL)
const useS3R2 = Boolean(
  process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY,
)

const createLog =
  (level: string, fn: typeof console.log) => (objOrMsg: object | string, msg?: string) => {
    if (typeof objOrMsg === 'string') {
      fn(JSON.stringify({ level, msg: objOrMsg }))
    } else {
      fn(JSON.stringify({ level, ...objOrMsg, msg: msg ?? (objOrMsg as { msg?: string }).msg }))
    }
  }

const structuredLogger = {
  level: process.env.PAYLOAD_LOG_LEVEL || 'info',
  trace: createLog('trace', console.debug),
  debug: createLog('debug', console.debug),
  info: createLog('info', console.log),
  warn: createLog('warn', console.warn),
  error: createLog('error', console.error),
  fatal: createLog('fatal', console.error),
  silent: () => {},
} as any

async function getCloudflareBindings(): Promise<{
  env: { D1?: unknown; R2?: unknown }
}> {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare')
  if (isCLI || !isProduction) {
    const { getPlatformProxy } = await import(/* webpackIgnore: true */ 'wrangler')
    return getPlatformProxy({
      environment: process.env.CLOUDFLARE_ENV,
      remoteBindings: isProduction,
    }) as Promise<{ env: { D1?: unknown; R2?: unknown } }>
  }
  return getCloudflareContext({ async: true }) as Promise<{ env: { D1?: unknown; R2?: unknown } }>
}

const cloudflare = usePostgres ? null : await getCloudflareBindings()

const r2PublicBase = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '')

function buildDb() {
  if (usePostgres) {
    return postgresAdapter({
      pool: {
        connectionString: process.env.DATABASE_URL!,
      },
      // First boot / empty DB: set PAYLOAD_PUSH_SCHEMA=true to sync collections
      push: process.env.PAYLOAD_PUSH_SCHEMA === 'true',
    })
  }

  if (!cloudflare?.env?.D1) {
    throw new Error('D1 binding missing — set DATABASE_URL for Postgres or run with Cloudflare bindings')
  }

  return sqliteD1Adapter({
    // Cloudflare bindings are typed loosely outside Workers runtime
    binding: cloudflare.env.D1 as any,
    prodMigrations: migrations,
  })
}

function buildStoragePlugins() {
  if (useS3R2) {
    const endpoint = process.env.R2_ENDPOINT
    if (!endpoint) {
      throw new Error('R2_ENDPOINT is required when using S3/R2 credentials')
    }
    return [
      s3Storage({
        bucket: process.env.R2_BUCKET!,
        alwaysInsertFields: true,
        useCompositePrefixes: true,
        collections: {
          media: {
            prefix: MEDIA_R2_DOMAIN_PREFIX,
            generateFileURL: r2PublicBase
              ? ({ filename, prefix }) => {
                  const path = [prefix, filename].filter(Boolean).join('/')
                  return `${r2PublicBase}/${path}`
                }
              : undefined,
          },
        },
        config: {
          credentials: {
            accessKeyId: process.env.R2_ACCESS_KEY_ID!,
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
          },
          region: process.env.R2_REGION || 'auto',
          endpoint,
          forcePathStyle: true,
        },
      }),
    ]
  }

  if (!cloudflare?.env?.R2) {
    console.warn('[payload] No R2 binding and no S3 credentials — media uploads will use local disk')
    return []
  }

  return [
    r2Storage({
      bucket: cloudflare.env.R2 as any,
      alwaysInsertFields: true,
      useCompositePrefixes: true,
      collections: {
        media: {
          prefix: MEDIA_R2_DOMAIN_PREFIX,
        },
      },
    }),
  ]
}

const nfPublicUrl = 'https://http--osp-kulno-payload--pjd4w4s6c7r6.code.run'
const allowedOrigins = [
  'https://ospkulno.pl',
  'https://www.ospkulno.pl',
  'https://cms.ospkulno.pl',
  nfPublicUrl,
  SITE_URL,
  'http://localhost:3000',
  'http://localhost:5173',
].filter((value, index, all) => Boolean(value) && all.indexOf(value) === index)

export default buildConfig({
  serverURL: SITE_URL,
  cors: allowedOrigins,
  csrf: allowedOrigins,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Pages, Posts, Albums, MenuItems],
  globals: [Site, Seo, Tools],
  endpoints: [
    {
      path: '/purge-front-cache',
      method: 'post',
      handler: async (req) => {
        if (!isSiteAdmin(req.user)) {
          return Response.json({ ok: false, error: 'Brak uprawnień' }, { status: 403 })
        }
        const result = await purgeFrontCache({ purgeEverything: true })
        if (!result.ok) {
          return Response.json(
            {
              ok: false,
              error: `Front nie wyczyścił cache (${result.status}): ${result.body.slice(0, 240)}`,
            },
            { status: 502 },
          )
        }
        return Response.json({ ok: true, purged: 'everything', front: result.body })
      },
    },
  ],
  folders: {
    browseByFolder: true,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: buildDb(),
  logger: isProduction ? structuredLogger : undefined,
  plugins: [
    ...buildStoragePlugins(),
    seoPlugin({
      collections: ['pages', 'posts'],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) => (typeof doc?.title === 'string' ? doc.title : ''),
      generateDescription: ({ doc }) => {
        if (typeof doc?.description === 'string') return doc.description
        if (typeof doc?.excerpt === 'string') return doc.excerpt
        return ''
      },
      generateImage: ({ doc }) => {
        const image = doc?.image ?? doc?.cover
        if (image && typeof image === 'object' && 'id' in image) return image.id
        if (typeof image === 'number' || typeof image === 'string') return image
        return ''
      },
      generateURL: ({ doc, collectionSlug, req }) => {
        if (collectionSlug === 'posts') return getPostURL(doc?.slug, req) || ''
        if (collectionSlug === 'albums') return getAlbumURL(doc?.slug, req) || ''
        return getPageURL(doc?.slug, req) || ''
      },
    }),
    (config) => ({
      ...config,
      collections: config.collections?.map((collection) => {
        if (collection.slug !== 'pages' && collection.slug !== 'posts') return collection
        return {
          ...collection,
          fields: collection.fields?.filter((field) => !('name' in field && field.name === 'meta')),
        }
      }),
    }),
  ],
})
