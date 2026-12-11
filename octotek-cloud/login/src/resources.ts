// Portal resources: videos and files staff show or send to clients (demo videos, decks, one-pagers).
// Files live in a Cloudflare R2 bucket (binding RESOURCES); the list of resources is catalog.json in the
// same bucket, so adding one needs no deploy. A resource can have a public watch link for clients.
import { randomToken } from './crypto'

export type Resource = {
  /** Short random id used in portal addresses. */
  id: string
  title: string
  description: string
  /** MIME type of the file, e.g. video/mp4. */
  type: string
  fileName: string
  /** R2 key of the file. */
  file: string
  bytes: number
  /** R2 key of the poster picture shown before a video plays. */
  poster: string | null
  posterType: string | null
  addedAt: string
  addedBy: string
  /** Unguessable slug of the public client link; null when the link is off. */
  publicSlug: string | null
}

export type StoredObject = { body: ReadableStream | null; contentType: string }
export type ByteRange = { offset: number; length: number }

/** What the portal needs from storage. The worker passes the R2 bucket; tests pass memory. */
export interface ResourceFiles {
  catalog(): Promise<{ resources: Resource[]; version: string | null }>
  /** Saves the catalog unless it changed since `version` was read; false means try again. */
  saveCatalog(resources: Resource[], version: string | null): Promise<boolean>
  get(key: string, range?: ByteRange): Promise<StoredObject | null>
  put(key: string, body: ReadableStream | ArrayBuffer, contentType: string): Promise<void>
  delete(key: string): Promise<void>
}

const CATALOG_KEY = 'catalog.json'

/** Largest upload through the portal (Cloudflare caps a request body at 100 MB). */
export const MAX_UPLOAD_BYTES = 95 * 1024 * 1024

// Only the parts of Cloudflare's R2Bucket used here, so the module does not need workers-types.
type R2Like = {
  get(
    key: string,
    options?: { range?: { offset: number; length: number } }
  ): Promise<{
    body: ReadableStream
    etag: string
    httpMetadata?: { contentType?: string }
    text(): Promise<string>
  } | null>
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | string,
    options?: {
      httpMetadata?: { contentType?: string }
      onlyIf?: { etagMatches?: string } | Headers
    }
  ): Promise<unknown | null>
  delete(key: string): Promise<void>
}

export function isR2Bucket(value: unknown): value is R2Like {
  return (
    !!value &&
    typeof (value as R2Like).get === 'function' &&
    typeof (value as R2Like).put === 'function'
  )
}

export function r2ResourceFiles(bucket: R2Like): ResourceFiles {
  return {
    async catalog() {
      const object = await bucket.get(CATALOG_KEY)
      if (!object) return { resources: [], version: null }
      const parsed = JSON.parse(await object.text()) as { resources?: Resource[] }
      return {
        resources: Array.isArray(parsed.resources) ? parsed.resources : [],
        version: object.etag
      }
    },
    async saveCatalog(resources, version) {
      const body = JSON.stringify({ resources }, null, 2)
      // A first save has no version; a conditional header that never matches keeps it from
      // overwriting a catalog someone else created a moment earlier.
      const onlyIf = version ? { etagMatches: version } : new Headers({ 'if-none-match': '*' })
      const saved = await bucket.put(CATALOG_KEY, body, {
        httpMetadata: { contentType: 'application/json' },
        onlyIf
      })
      return saved !== null
    },
    async get(key, range) {
      const object = await bucket.get(key, range ? { range } : undefined)
      if (!object) return null
      return {
        body: object.body,
        contentType: object.httpMetadata?.contentType ?? 'application/octet-stream'
      }
    },
    async put(key, body, contentType) {
      await bucket.put(key, body, { httpMetadata: { contentType } })
    },
    async delete(key) {
      await bucket.delete(key)
    }
  }
}

export const newResourceId = () => randomToken(6)
export const newPublicSlug = () => randomToken(12)

const SAFE_ID = /^[A-Za-z0-9_-]{4,64}$/
export const isResourceId = (value: string) => SAFE_ID.test(value)

/** Reads a Range header against a file of `size` bytes. null: no (usable) range, send it all.
 *  'invalid': a range the file cannot satisfy (416). */
export function parseRange(header: string | null, size: number): ByteRange | null | 'invalid' {
  if (!header) return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match || (match[1] === '' && match[2] === '')) return null
  if (match[1] === '') {
    const suffix = Math.min(Number(match[2]), size)
    if (suffix <= 0) return 'invalid'
    return { offset: size - suffix, length: suffix }
  }
  const start = Number(match[1])
  const end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1)
  if (start >= size || end < start) return 'invalid'
  return { offset: start, length: end - start + 1 }
}

/** Streams a stored file, honoring Range so videos can seek. */
export async function serveFile(
  request: Request,
  files: ResourceFiles,
  key: string,
  size: number,
  type: string,
  headers: Record<string, string>
): Promise<Response> {
  const range = parseRange(request.headers.get('range'), size)
  if (range === 'invalid') {
    return new Response(null, {
      status: 416,
      headers: { ...headers, 'content-range': `bytes */${size}` }
    })
  }
  const object = await files.get(key, range ?? undefined)
  if (!object) return new Response('Not found', { status: 404, headers })
  const out = new Headers({
    ...headers,
    'content-type': type || object.contentType,
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff'
  })
  if (range) {
    out.set('content-range', `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`)
    out.set('content-length', String(range.length))
    return new Response(request.method === 'HEAD' ? null : object.body, {
      status: 206,
      headers: out
    })
  }
  out.set('content-length', String(size))
  return new Response(request.method === 'HEAD' ? null : object.body, { status: 200, headers: out })
}

export function memoryResourceFiles(): ResourceFiles & {
  objects: Map<string, { data: Uint8Array; type: string }>
} {
  const objects = new Map<string, { data: Uint8Array; type: string }>()
  let catalog: Resource[] = []
  let version = 0
  return {
    objects,
    async catalog() {
      return { resources: structuredClone(catalog), version: version ? String(version) : null }
    },
    async saveCatalog(resources, expected) {
      if ((version ? String(version) : null) !== expected) return false
      catalog = structuredClone(resources)
      version += 1
      return true
    },
    async get(key, range) {
      const found = objects.get(key)
      if (!found) return null
      const data = range ? found.data.slice(range.offset, range.offset + range.length) : found.data
      return { body: new Blob([data as BlobPart]).stream(), contentType: found.type }
    },
    async put(key, body, contentType) {
      const data =
        body instanceof ArrayBuffer
          ? new Uint8Array(body)
          : new Uint8Array(await new Response(body).arrayBuffer())
      objects.set(key, { data, type: contentType })
    },
    async delete(key) {
      objects.delete(key)
    }
  }
}
