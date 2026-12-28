/**
 * Hugging Face model viewer — Host half.
 *
 * Registers two authenticated local routes under the Connection fetch bridge:
 *  - GET  /api/hf-model-viewer/info      reports the default download folder;
 *  - POST /api/hf-model-viewer/download  receives browser-streamed file bytes and
 *                                        writes them under the chosen local folder.
 *
 * All network requests to huggingface.co are issued by the browser half, so they
 * use the browser's current network and system proxy. This half never fetches
 * remote content; it only writes the bytes the browser already received.
 */
import { open, mkdir, rename, rm, stat, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve, sep } from 'node:path'

export const ROUTE_PREFIX = '/api/hf-model-viewer'

const PART_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

function debugLog() {}

const MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}\/[A-Za-z0-9][A-Za-z0-9._-]{0,143}$/
const INVALID_FILE_CHARS = /[\\<>:"|?*\u0000-\u001f]/g

/** Default folder used when the client does not send an explicit destination. */
export function defaultDownloadDir() {
  return join(homedir(), 'Downloads', 'HuggingFace')
}

/** Whether a value names one public-style repository id: `owner/name`. */
export function isValidModelId(value) {
  return typeof value === 'string' && MODEL_ID_RE.test(value)
}

/**
 * Turn a repository-relative file path into safe local path segments.
 * @param {string} value repository path using `/` separators.
 * @returns {string[] | null} segments, or null when the path is not acceptable.
 */
export function sanitizeFilePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return null
  const segments = value.split('/')
  const out = []
  for (const raw of segments) {
    if (raw === '' || raw === '.' || raw === '..') return null
    let segment = raw.replace(INVALID_FILE_CHARS, '_')
    /// Windows rejects trailing dots and spaces; strip them rather than failing late.
    segment = segment.replace(/[. ]+$/g, '')
    if (segment === '' || segment === '.' || segment === '..') return null
    out.push(segment)
  }
  return out
}

/**
 * Resolve the local destination for one model file.
 * @param {string} dir requested base folder; empty selects the default folder.
 * @param {string} modelId repository id (`owner/name`).
 * @param {string} filePath repository-relative file path.
 * @returns {{ baseDir: string, target: string } | null}
 */
export function resolveDownloadTarget(dir, modelId, filePath) {
  if (!isValidModelId(modelId)) return null
  const segments = sanitizeFilePath(filePath)
  if (segments === null) return null
  let baseDir
  if (dir === undefined || dir === null || dir === '') baseDir = defaultDownloadDir()
  else if (typeof dir === 'string' && isAbsolute(dir)) baseDir = resolve(dir)
  else return null
  const modelDir = resolve(baseDir, modelId)
  const target = resolve(modelDir, ...segments)
  if (target !== modelDir && !target.startsWith(modelDir + sep)) return null
  return { baseDir, target }
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function errorMessage(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

function abortError() {
  const error = new Error('aborted')
  error.name = 'AbortError'
  return error
}

/** Whether a partial file is still young enough to resume. Stale parts are removed. */
async function isFreshPart(path, info) {
  if (Date.now() - info.mtimeMs <= PART_MAX_AGE_MS) return true
  await rm(path, { force: true }).catch(() => {})
  return false
}

/** Find a partial download for a target: deterministic `<target>.part`, or a legacy `<target>.part-<id>`. */
async function findExistingPart(target) {
  try {
    const info = await stat(`${target}.part`)
    if (info.isFile() && info.size > 0 && await isFreshPart(`${target}.part`, info)) return { path: `${target}.part`, size: info.size }
  } catch {}
  const directory = dirname(target)
  const prefix = `${target.slice(directory.length + 1)}.part-`
  let entries = []
  try { entries = await readdir(directory) } catch { return null }
  let best = null
  for (const name of entries) {
    if (!name.startsWith(prefix)) continue
    try {
      const full = join(directory, name)
      const info = await stat(full)
      if (info.isFile() && info.size > 0 && await isFreshPart(full, info) && (best === null || info.size > best.size)) {
        best = { path: full, size: info.size }
      }
    } catch {}
  }
  return best
}

/** Delete stale partial files under the plugin's download root (7 days old, unfinished files only). */
export async function sweepStaleParts(root = defaultDownloadDir()) {
  let removed = 0
  const cutoff = Date.now() - PART_MAX_AGE_MS
  const walk = async (dir, depth) => {
    if (depth > 6) return
    let entries = []
    try { entries = await readdir(dir, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(full, depth + 1)
        continue
      }
      if (!entry.isFile()) continue
      if (!/\.part(?:-[0-9a-f]+)?$/i.test(entry.name)) continue
      try {
        const info = await stat(full)
        if (info.mtimeMs < cutoff) {
          await rm(full, { force: true })
          removed += 1
          debugLog('SWEEP stale part ' + JSON.stringify({ path: full, mtimeMs: info.mtimeMs, size: info.size }))
        }
      } catch {}
    }
  }
  await walk(root, 0)
  return removed
}

/** Remove every partial file for a target (fresh download). */
async function removeParts(target) {
  await rm(`${target}.part`, { force: true }).catch(() => {})
  const directory = dirname(target)
  const prefix = `${target.slice(directory.length + 1)}.part-`
  let entries = []
  try { entries = await readdir(directory) } catch { return }
  for (const name of entries) {
    if (name.startsWith(prefix)) await rm(join(directory, name), { force: true }).catch(() => {})
  }
}

/** Answer the default-folder query, and report any resumable partial file for a given target. */
let lastSweepAt = 0

export async function handleInfoRequest(request) {
  const body = { ok: true, defaultDir: defaultDownloadDir() }
  try {
    if (Date.now() - lastSweepAt > 30 * 60 * 1000) {
      lastSweepAt = Date.now()
      await sweepStaleParts().catch(() => {})
    }
    if (request && typeof request.url === 'string') {
      const url = new URL(request.url)
      const model = url.searchParams.get('model') ?? ''
      const filePath = url.searchParams.get('path') ?? ''
      const dirParam = url.searchParams.get('dir') ?? ''
      const resolved = resolveDownloadTarget(dirParam, model, filePath)
      if (resolved !== null) {
        const found = await findExistingPart(resolved.target)
        if (found !== null) body.partialBytes = found.size
      }
    }
  } catch {}
  return jsonResponse(200, body)
}

/**
 * Receive one file as a stream and write it below the destination folder.
 * The bytes come from the browser, which fetched them from huggingface.co.
 * @param {Request} request Fetch request carrying the file body and query parameters.
 * @returns {Promise<Response>} JSON result with the saved path and byte count.
 */
export async function handleDownloadRequest(request) {
  const url = new URL(request.url)
  const model = url.searchParams.get('model') ?? ''
  const filePath = url.searchParams.get('path') ?? ''
  const dirParam = url.searchParams.get('dir') ?? ''
  const sizeParam = url.searchParams.get('size') ?? ''
  const expected = /^\d+$/.test(sizeParam) ? Number(sizeParam) : null
  const offsetParam = url.searchParams.get('offset') ?? '0'
  const offset = /^\d+$/.test(offsetParam) ? Number(offsetParam) : NaN
  const uploadIdParam = url.searchParams.get('uploadId') ?? ''
  const lastParam = url.searchParams.get('last') ?? '1'
  const last = lastParam !== '0'
  debugLog('START ' + JSON.stringify({ model, filePath, offset: offsetParam, last, upload: uploadIdParam !== '' }))

  if (!isValidModelId(model)) return jsonResponse(400, { ok: false, error: 'invalid-model' })
  if (sanitizeFilePath(filePath) === null) return jsonResponse(400, { ok: false, error: 'invalid-path' })
  if (dirParam !== '' && !isAbsolute(dirParam)) return jsonResponse(400, { ok: false, error: 'invalid-directory' })
  if (expected !== null && !Number.isSafeInteger(expected)) return jsonResponse(400, { ok: false, error: 'invalid-size' })
  if (!Number.isSafeInteger(offset) || offset < 0) return jsonResponse(400, { ok: false, error: 'invalid-offset' })
  if (uploadIdParam !== '' && !/^[a-f0-9]{6,32}$/i.test(uploadIdParam)) return jsonResponse(400, { ok: false, error: 'invalid-upload-id' })
  const resolved = resolveDownloadTarget(dirParam, model, filePath)
  if (resolved === null) return jsonResponse(400, { ok: false, error: 'invalid-target' })
  if (request.body === null && (!last || offset === 0)) return jsonResponse(400, { ok: false, error: 'empty-body' })

  const { target } = resolved
  try {
    await mkdir(dirname(target), { recursive: true })
  } catch (error) {
    debugLog('MKDIR-FAIL ' + JSON.stringify({ target, message: errorMessage(error), code: error?.code }))
    return jsonResponse(400, { ok: false, error: `cannot-create-directory: ${errorMessage(error)}` })
  }
  try {
    const existing = await stat(target)
    if (existing.isDirectory()) return jsonResponse(409, { ok: false, error: 'target-is-directory' })
  } catch (error) {
    if (error?.code !== 'ENOENT') return jsonResponse(400, { ok: false, error: `cannot-inspect-target: ${errorMessage(error)}` })
  }

  let part = `${target}.part`
  let handle
  let reader
  let abortListener = null
  let bytes = 0
  try {
    if (offset === 0) {
      await removeParts(target)
      part = `${target}.part`
      handle = await open(part, 'wx')
    } else {
      const found = await findExistingPart(target)
      if (found === null || found.size !== offset) throw new Error('offset-mismatch')
      part = found.path
      handle = await open(part, 'r+')
    }
    reader = request.body === null ? null : request.body.getReader()
    if (request.signal) {
      if (request.signal.aborted) throw abortError()
      abortListener = () => {
        try { reader?.cancel(abortError()) } catch {}
      }
      request.signal.addEventListener('abort', abortListener, { once: true })
    }
    let position = offset
    if (reader !== null) {
      for (;;) {
        if (request.signal?.aborted === true) throw abortError()
        const { done, value } = await reader.read()
        if (done) break
        if (!(value instanceof Uint8Array)) throw new Error('invalid-chunk')
        bytes += value.byteLength
        if (expected !== null && offset + bytes > expected) throw new Error('size-mismatch')
        let remaining = value
        while (remaining.byteLength > 0) {
          const { bytesWritten } = await handle.write(remaining, 0, remaining.byteLength, position)
          if (!Number.isFinite(bytesWritten) || bytesWritten <= 0) throw new Error('write-stalled')
          position += bytesWritten
          remaining = remaining.subarray(bytesWritten)
        }
      }
    }
    if (request.signal?.aborted === true) throw abortError()
    await handle.close()
    handle = undefined
    const totalBytes = offset + bytes
    if (!last) {
      debugLog('CHUNK ' + JSON.stringify({ model, filePath, totalBytes }))
      return jsonResponse(200, { ok: true, partial: true, bytes: totalBytes })
    }
    if (expected !== null && totalBytes !== expected) throw new Error('size-mismatch')
    // Windows may refuse to replace an existing file atomically, or briefly hold the
    // freshly written file while antivirus scans it; retry for a few seconds before giving up.
    let renameError
    for (let attempt = 0; attempt < 20; attempt += 1) {
      try {
        await rename(part, target)
        renameError = undefined
        break
      } catch (error) {
        renameError = error
        const retryable = error?.code === 'EEXIST' || error?.code === 'EPERM' || error?.code === 'EACCES' || error?.code === 'ENOTEMPTY' || error?.code === 'EBUSY'
        if (!retryable) throw error
        try { await rm(target, { force: true }) } catch {}
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    }
    if (renameError !== undefined) throw renameError
    debugLog('OK ' + JSON.stringify({ model, filePath, target, totalBytes, expected }))
    return jsonResponse(200, { ok: true, path: target, bytes: totalBytes })
  } catch (error) {
    if (handle !== undefined) {
      try { await handle.close() } catch {}
    }
    try { await reader?.cancel() } catch {}
    // Keep a valid partial file so the next attempt can resume; only drop it when the
    // file turned out to be corrupt or the remote size changed (size-mismatch).
    if (errorMessage(error).includes('size-mismatch')) await rm(part, { force: true }).catch(() => {})
    if (request.signal?.aborted === true || error?.name === 'AbortError' || error?.code === 'ABORT_ERR') {
      debugLog('ABORTED ' + JSON.stringify({ model, filePath, offset, bytes, expected, message: errorMessage(error) }))
      return jsonResponse(499, { ok: false, error: 'aborted' })
    }
    const message = errorMessage(error)
    debugLog('ERROR ' + JSON.stringify({ model, filePath, offset, bytes, expected, aborted: request.signal?.aborted === true, name: error?.name, code: error?.code, message, stack: String(error?.stack || '').slice(0, 600) }))
    if (message.includes('size-mismatch')) return jsonResponse(422, { ok: false, error: 'size-mismatch' })
    return jsonResponse(400, { ok: false, error: message })
  } finally {
    if (abortListener !== null && request.signal) request.signal.removeEventListener('abort', abortListener)
    debugLog('END ' + JSON.stringify({ model, filePath, offset, bytes, expected }))
  }
}

/**
 * Register the Host routes while the Connection service is available.
 * @param {import('@deepseek-ai/cordis').Context} ctx plugin context.
 */
export function apply(ctx) {
  debugLog('APPLY host half loaded')
  sweepStaleParts().catch(() => {})
  ctx.inject(['connection'], (scoped) => {
    scoped.effect(() => scoped.connection.fetch.register({
      path: `${ROUTE_PREFIX}/info`,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: request => Promise.resolve(handleInfoRequest(request)),
    }), 'hf-model-viewer: info route')

    scoped.effect(() => scoped.connection.fetch.register({
      path: `${ROUTE_PREFIX}/download`,
      methods: ['POST'],
      requestBody: 'streaming',
      fetch: request => handleDownloadRequest(request),
    }), 'hf-model-viewer: download route')
  })
}
